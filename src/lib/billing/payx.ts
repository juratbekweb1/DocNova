import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  cancelPaymentTransaction,
  fulfillPaymentTransaction,
  type FulfillmentResult,
} from "@/lib/billing/provider";
import { sendAdminTelegramText } from "@/lib/telegram-ai-report";
import { invalidateSubscriptionCache } from "@/lib/billing/subscription";

/**
 * PayX (https://payx.uz/docs) integration helpers.
 *
 * A PayX checkout is stored as a Transaction whose id is the PayX invoice uuid, so the site can
 * always ask PayX for the real state of a payment (GET /invoice/{uuid}) instead of depending only
 * on the webhook reaching us. Older transactions used their own cuid as payer_reference and have
 * no uuid; only the webhook (or an admin) can settle those.
 */

export const PAYX_API_BASE = "https://backend.payx.uz/api/v1";
const PAYX_TIMEOUT_MS = 15_000;
/** PayX signs webhooks with a timestamp; older deliveries are refused as possible replays. */
const SIGNATURE_WINDOW_SECONDS = 300;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isPayxInvoiceUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export interface PayxInvoice {
  uuid: string;
  status: "pending" | "paid" | "cancelled" | string;
  amount: number | null;
  payerReference: string | null;
}

function apiKey(): string | null {
  return process.env.PAYX_API_KEY?.trim() || null;
}

/**
 * Creates a PayX invoice. Throws when PayX cannot be reached or answers without a pay link.
 * `uuid` is null only if PayX leaves it out of the answer and the pay link does not carry it.
 */
export async function createPayxInvoice(input: {
  payerReference: string;
  amount: number;
  description: string;
}): Promise<{ uuid: string | null; payUrl: string }> {
  const key = apiKey();
  if (!key) throw new Error("PAYX_API_KEY_MISSING");

  const res = await fetch(`${PAYX_API_BASE}/invoice`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      payer_reference: input.payerReference,
      amount: input.amount,
      description: input.description,
    }),
    signal: AbortSignal.timeout(PAYX_TIMEOUT_MS),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`PAYX_INVOICE_HTTP_${res.status}: ${text.slice(0, 300)}`);
  }

  const raw = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  const data = (raw && typeof raw.data === "object" && raw.data ? raw.data : raw) as Record<
    string,
    unknown
  > | null;
  const payUrl = data?.pay_url ?? raw?.pay_url;
  if (typeof payUrl !== "string" || !payUrl) {
    throw new Error("PAYX_INVOICE_BAD_RESPONSE");
  }
  const fromLink = payUrl.match(
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
  )?.[0];
  const uuid = isPayxInvoiceUuid(data?.uuid)
    ? data.uuid
    : isPayxInvoiceUuid(fromLink)
      ? fromLink
      : null;
  return { uuid: uuid ? uuid.toLowerCase() : null, payUrl };
}

/** Reads an invoice from PayX with our own token. Returns null when it cannot be read. */
export async function fetchPayxInvoice(uuid: string): Promise<PayxInvoice | null> {
  const key = apiKey();
  if (!key || !isPayxInvoiceUuid(uuid)) return null;

  try {
    const res = await fetch(`${PAYX_API_BASE}/invoice/${uuid}`, {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
      signal: AbortSignal.timeout(PAYX_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error(`[PAYX_STATUS_ERR] invoice ${uuid}: HTTP ${res.status}`);
      return null;
    }
    const raw = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    // Some PayX responses wrap the object in { data: ... }.
    const data = (raw && typeof raw.data === "object" && raw.data ? raw.data : raw) as Record<
      string,
      unknown
    > | null;
    if (!data) return null;
    const amount = Number(data.amount);
    return {
      uuid,
      status: String(data.status ?? "").toLowerCase(),
      amount: Number.isFinite(amount) ? amount : null,
      payerReference: typeof data.payer_reference === "string" ? data.payer_reference : null,
    };
  } catch (err) {
    console.error(`[PAYX_STATUS_ERR] invoice ${uuid}:`, err instanceof Error ? err.name : "error");
    return null;
  }
}

/**
 * Checks PayX's webhook signature: "sha256=" + HMAC_SHA256(timestamp + "." + rawBody, secret),
 * within ±5 minutes of now.
 */
export function verifyPayxSignature(
  rawBody: string,
  timestamp: string | null,
  signature: string | null,
  secret: string | null | undefined,
  nowSeconds = Math.floor(Date.now() / 1000)
): boolean {
  if (!secret || !timestamp || !signature) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > SIGNATURE_WINDOW_SECONDS) return false;

  const expected =
    "sha256=" + crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const a = crypto.createHash("sha256").update(signature.trim().toLowerCase()).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function formatUzs(amount: number): string {
  return Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/**
 * Tells the admins on Telegram that a payment went through. Never throws: a Telegram outage must
 * not undo or block a payment that is already recorded.
 */
export async function notifyPaymentReceived(
  result: FulfillmentResult,
  provider: string
): Promise<void> {
  if (result.alreadyProcessed) return;
  try {
    const [tx, user] = await Promise.all([
      prisma.transaction.findUnique({
        where: { id: result.transactionId },
        select: { amount: true, itemType: true },
      }),
      prisma.user.findUnique({
        where: { id: result.userId },
        select: { email: true, name: true, displayName: true },
      }),
    ]);
    const amount = tx?.amount ?? 0;
    const item =
      tx?.itemType === "TOKEN_PACK"
        ? "Token paketi"
        : result.planSlug === "premium"
          ? "Premium obuna"
          : "Pro obuna";
    const who = user?.displayName || user?.name || user?.email || result.userId;
    const until =
      tx?.itemType === "TOKEN_PACK"
        ? ""
        : `\nAmal qiladi: ${result.subscriptionEndDate.toISOString().slice(0, 10)} gacha`;
    await sendAdminTelegramText(
      `💰 Yangi to'lov!\n${item}: ${formatUzs(amount)} so'm\nFoydalanuvchi: ${who}${
        user?.email && user.email !== who ? ` (${user.email})` : ""
      }\nTo'lov tizimi: ${provider}${until}`
    );
  } catch (err) {
    console.error("[PAYMENT_TELEGRAM_ERR]", err instanceof Error ? err.message : err);
  }
}

/** Marks the transaction paid, grants the purchase and tells the admins (once). */
export async function settlePaidTransaction(
  transactionId: string,
  provider: string
): Promise<FulfillmentResult> {
  const result = await fulfillPaymentTransaction(transactionId, provider);
  invalidateSubscriptionCache(result.userId);
  await notifyPaymentReceived(result, provider);
  return result;
}

export type ReconcileOutcome = "PAID" | "FAILED" | "PENDING" | "SKIPPED";

/** Pages that re-check a still-unpaid invoice ask PayX at most this often per invoice. */
const RECHECK_INTERVAL_MS = 20_000;
const lastChecked = new Map<string, number>();

function recentlyChecked(id: string): boolean {
  const now = Date.now();
  const last = lastChecked.get(id);
  if (last && now - last < RECHECK_INTERVAL_MS) return true;
  lastChecked.set(id, now);
  if (lastChecked.size > 500) {
    for (const [key, at] of lastChecked)
      if (now - at > RECHECK_INTERVAL_MS) lastChecked.delete(key);
  }
  return false;
}

/**
 * Asks PayX for the real state of one pending PayX transaction and records it. Only invoices
 * whose amount matches the order are accepted.
 */
export async function reconcilePayxTransaction(tx: {
  id: string;
  provider: string;
  status: string;
  amount: number;
}): Promise<ReconcileOutcome> {
  if (tx.provider.toUpperCase() !== "PAYX" || tx.status !== "PENDING") return "SKIPPED";
  if (!isPayxInvoiceUuid(tx.id)) return "SKIPPED";

  const invoice = await fetchPayxInvoice(tx.id);
  if (!invoice) return "PENDING";

  if (invoice.status === "paid") {
    if (invoice.amount !== null && Math.abs(invoice.amount - tx.amount) > 0.01) {
      console.error(
        `[PAYX_AMOUNT_MISMATCH] ${tx.id}: expected ${tx.amount}, PayX says ${invoice.amount}`
      );
      return "PENDING";
    }
    await settlePaidTransaction(tx.id, "PAYX");
    return "PAID";
  }
  if (invoice.status === "cancelled" || invoice.status === "canceled") {
    await cancelPaymentTransaction(tx.id, "FAILED");
    return "FAILED";
  }
  return "PENDING";
}

/**
 * Re-checks recent pending PayX payments: one user's (when they open their pages) or everyone's
 * (admin pages and the daily cron). Errors are logged, never thrown, so callers can run it
 * before rendering without risking the page.
 */
export async function reconcilePendingPayx(
  options: { userId?: string; sinceHours?: number; limit?: number } = {}
): Promise<{ checked: number; paid: number }> {
  const { userId, sinceHours = 72, limit = 20 } = options;
  if (!apiKey()) return { checked: 0, paid: 0 };

  try {
    const pending = await prisma.transaction.findMany({
      where: {
        provider: { equals: "PAYX", mode: "insensitive" },
        status: "PENDING",
        createdAt: { gte: new Date(Date.now() - sinceHours * 3600_000) },
        ...(userId ? { userId } : {}),
      },
      select: { id: true, provider: true, status: true, amount: true },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    let paid = 0;
    let checked = 0;
    for (const tx of pending) {
      if (!isPayxInvoiceUuid(tx.id) || recentlyChecked(tx.id)) continue;
      checked++;
      try {
        if ((await reconcilePayxTransaction(tx)) === "PAID") paid++;
      } catch (err) {
        console.error("[PAYX_RECONCILE_ERR]", tx.id, err instanceof Error ? err.message : err);
      }
    }
    return { checked, paid };
  } catch (err) {
    console.error("[PAYX_RECONCILE_ERR]", err instanceof Error ? err.message : err);
    return { checked: 0, paid: 0 };
  }
}
