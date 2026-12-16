import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cancelPaymentTransaction } from "@/lib/billing/provider";
import {
  isPayxInvoiceUuid,
  reconcilePayxTransaction,
  settlePaidTransaction,
  verifyPayxSignature,
} from "@/lib/billing/payx";
import { verifySharedSecret } from "@/lib/security/internal-secret";

/**
 * PayX payment webhook (https://payx.uz/docs#webhooks).
 *
 * PayX sends `Authorization: Bearer <secret>` and `X-PayX-Signature: sha256=HMAC(ts + "." + body)`,
 * where the secret is the project's webhook_secret or, if none is set, its production token.
 * Either proof is accepted. When neither matches (for example a webhook_secret was set in the
 * PayX cabinet but not in Vercel), the body is not trusted: the invoice is re-read from the PayX
 * API with our own token and only that answer can mark the order paid.
 */
export async function POST(req: Request) {
  try {
    const secrets = [process.env.PAYX_WEBHOOK_SECRET, process.env.PAYX_API_KEY]
      .map((s) => s?.trim())
      .filter((s): s is string => Boolean(s));
    if (secrets.length === 0) {
      console.error("[PAYX_WEBHOOK_ERR] PAYX_WEBHOOK_SECRET / PAYX_API_KEY is not configured.");
      return NextResponse.json(
        {
          error: "Payment provider webhook authentication is not configured on server.",
          code: "PAYX_UNCONFIGURED",
        },
        { status: 503 }
      );
    }

    const rawBody = await req.text();

    const authHeader =
      req.headers.get("authorization") ||
      req.headers.get("x-payx-secret") ||
      req.headers.get("x-secret-key");
    const providedToken = authHeader?.replace(/^Bearer\s+/i, "").trim();
    const timestamp = req.headers.get("x-payx-timestamp");
    const signature = req.headers.get("x-payx-signature");
    const authenticated = secrets.some(
      (secret) =>
        verifySharedSecret(providedToken, secret) ||
        verifyPayxSignature(rawBody, timestamp, signature, secret)
    );

    let body: Record<string, unknown> | null = null;
    try {
      const parsed = JSON.parse(rawBody);
      body = parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      body = null;
    }
    if (!body) {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: authenticated ? 400 : 401 }
      );
    }

    // New checkouts are stored under the invoice uuid; older ones under payer_reference.
    const candidates = [
      body.invoice_uuid,
      body.payer_reference,
      body.reference,
      body.order_id,
    ].filter((v): v is string => typeof v === "string" && v.length > 0 && v.length <= 128);
    if (candidates.length === 0) {
      return NextResponse.json(
        { error: "No valid transaction reference provided" },
        { status: authenticated ? 400 : 401 }
      );
    }

    let transaction = null;
    for (const id of candidates) {
      transaction = await prisma.transaction.findUnique({ where: { id } });
      if (transaction) break;
    }

    // Only PayX transactions may be settled by the PayX webhook.
    if (!transaction || transaction.provider.toUpperCase() !== "PAYX") {
      if (!authenticated) {
        return NextResponse.json(
          { error: "Invalid webhook credentials or signature", code: "UNAUTHORIZED" },
          { status: 401 }
        );
      }
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    // Idempotency: repeats of a processed payment get a 2xx so PayX stops retrying.
    if (transaction.status === "COMPLETED" || transaction.status === "PAID") {
      return NextResponse.json({
        success: true,
        message: "Transaction already processed and completed",
      });
    }

    // Whenever we can, take the payment state from the PayX API rather than the request body.
    if (isPayxInvoiceUuid(transaction.id)) {
      const outcome = await reconcilePayxTransaction(transaction);
      if (outcome === "PAID" || outcome === "FAILED") {
        return NextResponse.json({ success: true, message: `Transaction ${outcome}` });
      }
      if (!authenticated) {
        return NextResponse.json(
          { error: "Invalid webhook credentials or signature", code: "UNAUTHORIZED" },
          { status: 401 }
        );
      }
      // PayX could not confirm yet (API slow or down): fall through to the signed body.
    } else if (!authenticated) {
      return NextResponse.json(
        { error: "Invalid webhook credentials or signature", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    const status = String(body.status ?? "").toLowerCase();
    const amount = body.amount !== undefined ? parseFloat(String(body.amount)) : undefined;

    if (amount !== undefined && !isNaN(amount) && Math.abs(amount - transaction.amount) > 0.01) {
      console.error(
        `[PAYX_AMOUNT_MISMATCH] Transaction ${transaction.id}: Expected ${transaction.amount}, received ${amount}`
      );
      return NextResponse.json(
        { error: "Amount mismatch between webhook and recorded transaction" },
        { status: 400 }
      );
    }

    if (["paid", "completed", "success", "approved"].includes(status)) {
      await settlePaidTransaction(transaction.id, "PAYX");
      return NextResponse.json({ success: true, message: "Payment processed successfully" });
    }
    if (["failed", "cancelled", "canceled", "rejected"].includes(status)) {
      await cancelPaymentTransaction(transaction.id, "FAILED");
      return NextResponse.json({ success: true, message: "Transaction marked as failed" });
    }

    return NextResponse.json({ error: "Unhandled transaction status" }, { status: 400 });
  } catch (error) {
    console.error("[PAYX_WEBHOOK_ERR]", error);
    return NextResponse.json({ error: "Internal webhook processing error" }, { status: 500 });
  }
}
