"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { CreditCard, ShieldCheck, Loader2, Lock } from "lucide-react";
import { useSession } from "next-auth/react";
import { useLanguage } from "@/components/providers/language-provider";
import { useLandingCopy } from "@/components/marketing/landing-i18n";
import { usePromo } from "@/hooks/use-promo";
import { NEW_YEAR_PROMO, planPrice, type BillingCycle } from "@/lib/billing/plan-prices";
import { cn, formatUzs } from "@/lib/utils";
import { NovaStar } from "@/components/holiday/nova-star";
import { CountingPrice } from "./counting-price";
import { PromoCountdown } from "./promo-countdown";
import styles from "./checkout.module.css";

function CheckoutContent() {
  const { t } = useLanguage();
  const p = useLandingCopy().pricing;
  const searchParams = useSearchParams();
  const _router = useRouter();
  const { status } = useSession();

  const plan = searchParams?.get("plan") === "premium" ? "premium" : "pro";

  const [cycle, setCycle] = useState<BillingCycle>(
    searchParams?.get("cycle") === "yearly" ? "yearly" : "monthly"
  );
  const { ready: promoReady, applies: promo, refresh: refreshPromo } = usePromo();

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      const back = `/checkout?plan=${plan}&cycle=${cycle}`;
      _router.push(`/login?callbackUrl=${encodeURIComponent(back)}`);
    }
  }, [status, _router, plan, cycle]);

  if (status === "unauthenticated" || status === "loading" || !promoReady) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  const isPremium = plan === "premium";
  const planName = isPremium ? t.premiumPlan : t.proPlan;
  const amount = planPrice(plan, cycle, promo);
  const fullAmount = planPrice(plan, cycle);
  const priceLabel = `${formatUzs(amount)} ${p.currency}`;
  const fullPriceLabel = `${formatUzs(fullAmount)} ${p.currency}`;
  const periodLabel = cycle === "yearly" ? p.perYear : p.perMonth;
  const planDesc = isPremium ? t.premiumPlanDesc : t.proPlanDesc;

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setError(null);

    try {
      // Every card payment goes through PayX, the only gateway in use.
      const res = await fetch("/api/checkout/payx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          billingCycle: cycle,
          expectedAmount: amount,
          provider: "payx",
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (errData.code === "PRICE_CHANGED") {
          await refreshPromo();
          throw new Error(p.priceChanged);
        }
        throw new Error(errData.error || t.paymentStartFailed);
      }

      const data = await res.json();
      const targetUrl = data.pay_url || data.paymentUrl || data.url;

      if (targetUrl) {
        window.location.href = targetUrl;
      } else {
        throw new Error(t.paymentStartFailed);
      }
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "To'lov tizimi bilan bog'lanishda xatolik yuz berdi";
      console.error(err);
      setIsProcessing(false);
      setError(errorMsg);
    }
  };

  return (
    <div className="text-foreground relative min-h-screen overflow-hidden bg-transparent">
      <main className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t.checkoutTitle}</h1>
          <p className="text-foreground-secondary mt-4 max-w-2xl">{t.checkoutDesc}</p>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[1.12fr_1fr] lg:gap-10">
          {/* Payment Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <form
              onSubmit={handlePayment}
              className="bg-surface border-border space-y-5 rounded-[1.75rem] border p-5 sm:p-8"
            >
              <h2 className="flex items-center gap-2 text-xl font-bold">
                <CreditCard className="text-primary h-5 w-5" />
                {t.paymentMethod}
              </h2>
              <ul className="flex flex-wrap gap-2">
                {["Uzcard", "Humo", "Visa"].map((card) => (
                  <li
                    key={card}
                    className="border-border bg-surface-elevated rounded-lg border px-3.5 py-1.5 text-sm font-bold"
                  >
                    {card}
                  </li>
                ))}
              </ul>

              {/* Card details are entered only on the secure payment page, never here. */}
              <p className="text-foreground-secondary flex items-start gap-2 text-sm leading-relaxed">
                <Lock className="text-primary mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Karta ma&apos;lumotlarini keyingi bosqichda — himoyalangan to&apos;lov sahifasida
                  kiritasiz. Obuna to&apos;lovdan so&apos;ng avtomatik yoqiladi.
                </span>
              </p>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isProcessing}
                className={cn(
                  styles.pay,
                  "bg-primary text-primary-foreground mt-3 w-full rounded-2xl font-bold disabled:cursor-not-allowed disabled:opacity-70"
                )}
              >
                <div className="flex items-center justify-center gap-2 px-4 py-4 sm:px-6">
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      {t.processing}
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      <span>
                        {t.payNow} — <span className="whitespace-nowrap">{priceLabel}</span>
                      </span>
                    </>
                  )}
                </div>
              </button>
              <p className="text-foreground-secondary mt-4 flex items-center justify-center gap-1.5 text-center text-xs">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t.paymentsSecure}
              </p>
            </form>
            {promo && <PromoCountdown />}
          </motion.div>

          {/* Order Summary */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div
              className={cn(styles.ticket, isPremium ? styles.premium : styles.pro, "p-5 sm:p-8")}
            >
              <h2 className="text-foreground mb-5 text-xl font-bold">{t.orderSummary}</h2>

              <div
                role="radiogroup"
                aria-label={p.period}
                className="border-border mb-6 grid grid-cols-2 gap-1 rounded-xl border p-1"
              >
                {(["monthly", "yearly"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={cycle === option}
                    disabled={isProcessing}
                    onClick={() => setCycle(option)}
                    className={cn(
                      "rounded-lg px-3 py-2.5 text-sm font-bold transition-colors",
                      cycle === option
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground-secondary hover:text-foreground"
                    )}
                  >
                    {option === "monthly" ? p.monthly : p.yearly}
                  </button>
                ))}
              </div>

              <div>
                <div className="mb-3 flex items-end justify-between gap-4">
                  <span className="text-foreground text-xl font-bold">{planName}</span>
                  <span className="text-right">
                    {promo && (
                      <s
                        className={cn(
                          styles.oldPrice,
                          "text-foreground-muted inline-block text-base font-semibold"
                        )}
                      >
                        {fullPriceLabel}
                      </s>
                    )}
                    <span className="text-foreground block text-3xl leading-tight font-black tracking-tight whitespace-nowrap sm:text-4xl">
                      <CountingPrice value={amount} from={fullAmount} currency={p.currency} />
                    </span>
                    <span className="text-foreground-secondary block text-sm">{periodLabel}</span>
                  </span>
                </div>
                {promo && (
                  <p className="mb-3 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200">
                    <strong>
                      {p.promoBadge}: −{NEW_YEAR_PROMO.percentOff}%.
                    </strong>{" "}
                    {p.promoNext} {fullPriceLabel} {periodLabel}.
                  </p>
                )}
                <p className="text-foreground-secondary text-sm">{planDesc}</p>
              </div>

              <div className={cn(styles.perforation, "-mx-5 my-6 sm:-mx-8")} />

              <ul className="space-y-3.5">
                {(isPremium ? p.premium : p.pro).map((feat, i) => (
                  <li
                    key={i}
                    className={cn(styles.item, "flex items-start gap-3")}
                    style={{ "--i": i } as React.CSSProperties}
                  >
                    <NovaStar className="text-gilt mt-0.5 h-4 w-4 shrink-0" />
                    <span className="text-foreground text-sm font-medium">{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  // No Suspense here: the browser wakes such a part only on the first click, which gets lost.
  return <CheckoutContent />;
}
