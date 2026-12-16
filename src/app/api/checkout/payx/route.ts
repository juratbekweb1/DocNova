import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import { resolveTokenPackById, buildCustomTokenPack } from "@/lib/billing/token-packs";
import { checkoutRateLimiter } from "@/lib/security/rate-limiter";

/** PayX invoice call limit; the user is waiting on the checkout button. */
const PAYX_TIMEOUT_MS = 15_000;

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
    const amount = tokenPack
      ? tokenPack.amountUzs
      : rawPlan === "premium"
        ? isYearly
          ? 662_000
          : 69_000
        : isYearly
          ? 374_000
          : 39_000;

    // No key, no invoice: say so before a transaction row is written.
    const PAYX_API_KEY = process.env.PAYX_API_KEY;
    if (!PAYX_API_KEY) {
      console.error("[PAYX_CHECKOUT_ERR] PAYX_API_KEY is not configured.");
      return NextResponse.json(
        { error: "Payment gateway credentials are not configured" },
        { status: 503 }
      );
    }

    // Create a pending transaction
    const transaction = await prisma.transaction.create({
      data: {
        userId: session.user.id,
        amount,
        provider: "PAYX",
        status: "PENDING",
        itemType: tokenPack ? "TOKEN_PACK" : "SUBSCRIPTION",
      },
    });

    // A checkout whose invoice never came cannot be paid: mark it FAILED so it does not sit as
    // PENDING forever and skew the admin checkout-to-payment figures.
    const failCheckout = async (reason: string) => {
      console.error("[PAYX_CHECKOUT_ERR]", reason);
      await prisma.transaction
        .update({ where: { id: transaction.id }, data: { status: "FAILED" } })
        .catch(() => undefined);
      return NextResponse.json({ error: "Payment gateway error" }, { status: 502 });
    };

    // Call PayX invoice creation API
    let payxRes: Response;
    try {
      payxRes = await fetch("https://backend.payx.uz/api/v1/invoice", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${PAYX_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          payer_reference: transaction.id,
          amount,
        }),
        signal: AbortSignal.timeout(PAYX_TIMEOUT_MS),
      });
    } catch (err) {
      return failCheckout(`invoice request failed: ${err instanceof Error ? err.name : "error"}`);
    }

    if (!payxRes.ok) {
      const errorText = await payxRes.text().catch(() => "");
      return failCheckout(`invoice HTTP ${payxRes.status}: ${errorText.slice(0, 300)}`);
    }

    const payxData = (await payxRes.json().catch(() => null)) as { pay_url?: unknown } | null;

    if (!payxData || typeof payxData.pay_url !== "string" || !payxData.pay_url) {
      return failCheckout("invoice response has no pay_url");
    }

    return NextResponse.json({
      pay_url: payxData.pay_url,
      paymentUrl: payxData.pay_url,
      transactionId: transaction.id,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    console.error("PayX API error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
