"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { CreditCard, ShieldCheck, CheckCircle, Loader2, Lock } from "lucide-react";
import { useSession } from "next-auth/react";
import { useLanguage } from "@/components/providers/language-provider";

function CheckoutContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const _router = useRouter();
  const { status } = useSession();

  const plan = searchParams?.get("plan") === "premium" ? "premium" : "pro";

  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      _router.push(`/login?callbackUrl=/checkout?plan=${plan}`);
    }
  }, [status, _router, plan]);

  if (status === "unauthenticated" || status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  const isPremium = plan === "premium";
  const planName = isPremium ? t.premiumPlan : t.proPlan;
  const planPrice = isPremium ? t.pricePremium : t.pricePro;
  const planDesc = isPremium ? t.premiumPlanDesc : t.proPlanDesc;

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    try {
      // Every card payment goes through PayX, the only gateway in use.
      const res = await fetch("/api/checkout/payx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          provider: "payx",
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to generate payment url");
      }

      const data = await res.json();
      const targetUrl = data.pay_url || data.paymentUrl || data.url;

      if (targetUrl) {
        window.location.href = targetUrl;
      } else {
        throw new Error("No payment url returned");
      }
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "To'lov tizimi bilan bog'lanishda xatolik yuz berdi";
      console.error(err);
      setIsProcessing(false);
      alert(`Xatolik: ${errorMsg}`);
    }
  };

  return (
    <div className="text-foreground relative min-h-screen overflow-hidden bg-transparent">
      <main className="relative z-10 mx-auto max-w-7xl px-6 py-12 lg:py-24">
        <div className="mb-12">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{t.checkoutTitle}</h1>
          <p className="text-foreground-secondary mt-4 max-w-2xl">{t.checkoutDesc}</p>
        </div>

        <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:gap-24">
          {/* Payment Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="mb-6 flex items-center gap-2 text-xl font-bold">
              <CreditCard className="text-primary h-5 w-5" />
              {t.paymentMethod}
            </h2>

            <form
              onSubmit={handlePayment}
              className="bg-surface-elevated/90 border-border space-y-6 rounded-3xl border p-6 shadow-lg sm:p-8"
            >
              <div className="border-primary bg-primary text-primary-foreground rounded-xl border py-2.5 text-center text-xs font-bold uppercase shadow-sm">
                To&apos;lov &middot; Uzcard / Humo / Visa
              </div>

              {/* Card details are entered only on the secure payment page, never here. */}
              <p className="text-foreground-secondary flex items-start gap-2 text-sm leading-relaxed">
                <Lock className="text-primary mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Karta ma&apos;lumotlarini keyingi bosqichda — himoyalangan to&apos;lov sahifasida
                  kiritasiz. Obuna to&apos;lovdan so&apos;ng avtomatik yoqiladi.
                </span>
              </p>

              <button
                type="submit"
                disabled={isProcessing}
                className="group bg-primary text-primary-foreground relative mt-8 w-full overflow-hidden rounded-xl p-px font-bold shadow-lg transition-all disabled:cursor-not-allowed disabled:opacity-70"
              >
                <div className="bg-primary relative flex items-center justify-center gap-2 rounded-xl px-6 py-4">
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      {t.processing}
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      {t.payNow} — {planPrice}
                    </>
                  )}
                </div>
              </button>
              <p className="text-foreground-secondary mt-4 flex items-center justify-center gap-1.5 text-center text-xs">
                <ShieldCheck className="h-3.5 w-3.5" />
                Payments are secure and encrypted
              </p>
            </form>
          </motion.div>

          {/* Order Summary */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div
              className={`relative overflow-hidden rounded-3xl border p-8 shadow-lg ${isPremium ? "bg-surface-elevated/40 border-violet-500/30" : "bg-surface-elevated/40 border-primary/30"}`}
            >
              <div
                className={`pointer-events-none absolute top-0 right-0 h-64 w-64 translate-x-1/2 -translate-y-1/2 rounded-full ${
                  isPremium
                    ? "bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.18)_0%,transparent_70%)]"
                    : "bg-[radial-gradient(circle_at_center,rgba(14,165,233,0.18)_0%,transparent_70%)]"
                }`}
              />

              <h2 className="text-foreground relative z-10 mb-6 text-xl font-bold">
                {t.orderSummary}
              </h2>

              <div className="border-border relative z-10 mb-6 border-b pb-6">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-foreground-secondary text-lg font-medium">{planName}</span>
                  <span className="text-foreground text-3xl font-black">{planPrice}</span>
                </div>
                <p className="text-foreground-secondary text-sm">{planDesc}</p>
              </div>

              <ul className="relative z-10 space-y-4">
                {[
                  t.featAiWritingTitle,
                  t.featAtsTitle,
                  t.featExportTitle,
                  t.featPreviewTitle,
                  t.featTemplatesTitle,
                  t.featVersionsTitle,
                ].map((feat, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <CheckCircle
                      className={`h-5 w-5 shrink-0 ${isPremium ? "text-violet-500" : "text-primary"}`}
                    />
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
  return (
    <Suspense fallback={<div className="min-h-screen bg-transparent" />}>
      <CheckoutContent />
    </Suspense>
  );
}
