import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import { resolveTokenPackById, buildCustomTokenPack } from "@/lib/billing/token-packs";
import { checkoutRateLimiter } from "@/lib/security/rate-limiter";
import { createPayxInvoice } from "@/lib/billing/payx";
import { planPrice, type PaidPlan } from "@/lib/billing/plan-prices";
import { isUserEligibleForPromo } from "@/lib/billing/promo-eligibility";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Each call creates a transaction and a PayX invoice, so a script must not loop it.
    const limit = await checkoutRateLimiter.checkDistributed(`checkout_${session.user.id}`);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Juda ko'p urinish. Bir necha daqiqadan so'ng qayta urinib ko'ring." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawPlan = (body.plan || "").toString().trim().toLowerCase();
    const tokenPackId = (body.tokenPackId || "").toString().trim().toUpperCase();
    const billingCycle = body.billingCycle === "yearly" ? "yearly" : "monthly";

    const customTokenCount =
      typeof body.customTokens === "number" && body.customTokens >= 1
        ? Math.min(Math.round(body.customTokens), 500)
        : null;

    let tokenPack = tokenPackId ? resolveTokenPackById(tokenPackId) : undefined;
    if (!tokenPack && customTokenCount) {
      tokenPack = buildCustomTokenPack(customTokenCount);
    }

    if (!tokenPack && !["pro", "premium"].includes(rawPlan)) {
      return NextResponse.json({ error: "Invalid plan or token pack" }, { status: 400 });
    }

    const isYearly = billingCycle === "yearly";
    // The promo covers subscriptions only; token packs always keep their own price.
    const withPromo = tokenPack ? false : await isUserEligibleForPromo(session.user.id);
    const amount = tokenPack
      ? tokenPack.amountUzs
      : planPrice(rawPlan as PaidPlan, billingCycle, withPromo);

    // The page shows a price before this call. If it no longer holds (the promo ended or was
    // already used), say so instead of sending the buyer to pay a different amount.
    if (!tokenPack && typeof body.expectedAmount === "number" && body.expectedAmount !== amount) {
      return NextResponse.json(
        {
          error: "Narx yangilandi. Yangi narxni ko'rib, qayta urinib ko'ring.",
          code: "PRICE_CHANGED",
        },
        { status: 409 }
      );
    }

    // No key, no invoice: say so before a transaction row is written.
    if (!process.env.PAYX_API_KEY?.trim()) {
      console.error("[PAYX_CHECKOUT_ERR] PAYX_API_KEY is not configured.");
      return NextResponse.json(
        { error: "Payment gateway credentials are not configured" },
        { status: 503 }
      );
    }

    const itemType = tokenPack ? "TOKEN_PACK" : "SUBSCRIPTION";
    const description = tokenPack
      ? `DocNova: ${tokenPack.tokens} token`
      : `DocNova ${rawPlan === "premium" ? "Premium" : "Pro"} (${isYearly ? "1 yil" : "1 oy"})`;

    // The invoice comes first: the transaction is stored under the PayX invoice uuid, so the
    // site can later ask PayX for the payment's real state even if the webhook never arrives.
    // payer_reference is our own fallback key, used only if PayX gives no uuid.
    const payerReference = `dn-${randomUUID()}`;
    let invoice: { uuid: string | null; payUrl: string };
    try {
      invoice = await createPayxInvoice({ payerReference, amount, description });
    } catch (err) {
      console.error("[PAYX_CHECKOUT_ERR]", err instanceof Error ? err.message : err);
      return NextResponse.json({ error: "Payment gateway error" }, { status: 502 });
    }

    const transaction = await prisma.transaction.create({
      data: {
        id: invoice.uuid ?? payerReference,
        userId: session.user.id,
        amount,
        provider: "PAYX",
        status: "PENDING",
        itemType,
      },
    });

    return NextResponse.json({
      pay_url: invoice.payUrl,
      paymentUrl: invoice.payUrl,
      transactionId: transaction.id,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    console.error("PayX API error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
