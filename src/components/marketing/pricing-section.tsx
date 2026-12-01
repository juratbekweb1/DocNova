"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/providers/language-provider";
import { NovaStar } from "@/components/ui/nova-star";
import { useLandingCopy } from "./landing-i18n";

type DbPlan = {
  slug: string;
  priceYearly: number;
  priceMonthly: number;
};

type Plan = {
  name: string;
  title: string;
  price: string;
  period: string;
  billingDetails: string;
  description: string;
  features: { name: string; included: boolean }[];
  cta: string;
  ctaHref: string;
  tone: "paper" | "ink" | "gilt";
  label?: string;
};

export function PricingSection() {
  const { t } = useLanguage();
  const p = useLandingCopy().pricing;
  const [isYearly, setIsYearly] = useState(false);
  const [dbPlans, setDbPlans] = useState<DbPlan[]>([]);

  React.useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      fetch("/api/plans")
        .then((res) => res.json())
        .then((data) => {
          if (!active || !Array.isArray(data)) return;
          const pro = data.find((p: DbPlan) => p.slug === "pro");
          const premium = data.find((p: DbPlan) => p.slug === "premium");
          const matchesDefaults =
            (!pro || (pro.priceMonthly === 39000 && pro.priceYearly === 374000)) &&
            (!premium || (premium.priceMonthly === 69000 && premium.priceYearly === 662000));
          if (!matchesDefaults) {
            setDbPlans(data);
          }
        })
        .catch(() => {});
    }, 800);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const getDbPrice = (slug: string, yearly: boolean) => {
    const p = dbPlans.find((plan) => plan.slug === slug);
    if (!p) return null;
    return yearly ? p.priceYearly : p.priceMonthly;
  };

  const formatPrice = (price: number | null | undefined, defaultStr: string) => {
    if (price == null) return defaultStr;
    return price.toLocaleString();
  };

  const plans: Plan[] = [
    {
      name: "FREE",
      title: t.freePlan || "Bepul",
      price: "0",
      period: "",
      billingDetails: p.forever,
      description: t.freePlanDesc || "Asosiy imkoniyatlar bilan tanishish uchun.",
      features: [
        { name: p.free[0], included: true },
        { name: p.free[1], included: true },
        { name: p.free[2], included: true },
        { name: p.free[3], included: false },
        { name: p.free[4], included: false },
        { name: p.free[5], included: false },
      ],
      cta: t.startBuildingFree || "Boshlash",
      ctaHref: "/register",
      tone: "paper",
    },
    {
      name: "PRO",
      title: t.proPlan || "Pro",
      price: formatPrice(getDbPrice("pro", isYearly), isYearly ? "374,000" : "39,000"),
      period: isYearly ? p.perYear : p.perMonth,
      billingDetails: isYearly ? p.yearlyPro : p.billedMonthly,
      description: t.proPlanDesc || "Karyerangizni yangi bosqichga ko'taring.",
      features: [
        { name: p.pro[0], included: true },
        { name: p.pro[1], included: true },
        { name: p.pro[2], included: true },
        { name: p.pro[3], included: true },
        { name: p.pro[4], included: true },
        { name: p.pro[5], included: true },
        { name: p.pro[6], included: false },
        { name: p.pro[7], included: false },
      ],
      cta: t.viewPlans || "Pro'ga o'tish",
      ctaHref: "/checkout?plan=pro",
      tone: "ink",
      label: p.recommended,
    },
    {
      name: "PREMIUM",
      title: t.premiumPlan || "Premium",
      price: formatPrice(getDbPrice("premium", isYearly), isYearly ? "662,000" : "69,000"),
      period: isYearly ? p.perYear : p.perMonth,
      billingDetails: isYearly ? p.yearlyPremium : p.billedMonthly,
      description: t.premiumPlanDesc || "Cheksiz imkoniyatlar, barcha cheklovlardan ozod bo'ling.",
      features: [
        { name: p.premium[0], included: true },
        { name: p.premium[1], included: true },
        { name: p.premium[2], included: true },
        { name: p.premium[3], included: true },
        { name: p.premium[4], included: true },
        { name: p.premium[5], included: true },
        { name: p.premium[6], included: true },
        { name: p.premium[7], included: true },
      ],
      cta: t.viewPlans || "Premium olish",
      ctaHref: "/checkout?plan=premium",
      tone: "gilt",
      label: p.full,
    },
  ];

  return (
    <section
      id="pricing"
      className="mx-auto w-full max-w-7xl scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32 lg:px-10"
    >
      <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="eyebrow flex items-center gap-3">
            <span>04</span>
            <span className="bg-border h-px w-8" aria-hidden="true" />
            <span>{t.pricingTagline || "Oddiy va shaffof"}</span>
          </p>
          <h2 className="font-display text-display-md text-foreground mt-6 max-w-2xl text-balance">
            {t.pricingTitle || "Tariflar"}
          </h2>
        </div>

        {/* Billing period */}
        <div className="lg:col-span-5 lg:flex lg:justify-end">
          <div
            role="radiogroup"
            aria-label={p.period}
            className="bg-surface-elevated inline-flex items-center gap-1 rounded-full p-1"
          >
            {[
              { yearly: false, label: p.monthly },
              { yearly: true, label: p.yearly },
            ].map((opt) => {
              const active = isYearly === opt.yearly;
              return (
                <button
                  key={opt.label}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setIsYearly(opt.yearly)}
                  className={cn(
                    "relative flex items-center gap-2 rounded-full px-5 py-2 text-[13px] font-medium transition-colors",
                    active ? "text-foreground" : "text-foreground-muted hover:text-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="shared-pricing-toggle"
                      className="bg-surface absolute inset-0 rounded-full shadow-sm"
                      transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    />
                  )}
                  <span className="relative">{opt.label}</span>
                  {opt.yearly && (
                    <span className="text-gilt-700 dark:text-gilt-300 relative font-mono text-[10px] tracking-[0.06em]">
                      −20%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-14 grid items-stretch gap-4 lg:grid-cols-3 lg:gap-5">
        {plans.map((plan) => {
          const ink = plan.tone === "ink";
          return (
            <article
              key={plan.name}
              className={cn(
                "relative flex flex-col overflow-hidden rounded-[1.5rem] p-7 sm:p-9",
                ink
                  ? "neon-glass neon-strong bg-ink text-ink-foreground lg:-my-4 lg:py-13"
                  : "neon-glass"
              )}
            >
              {ink && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-28 -right-28 h-64 w-64 rounded-full bg-[radial-gradient(circle,oklch(0.81_0.125_77/0.22),transparent_65%)]"
                />
              )}

              <div className="flex items-center justify-between gap-3">
                <h3
                  className={cn(
                    "font-display text-[1.875rem] leading-none",
                    ink ? "text-ink-foreground" : "text-foreground"
                  )}
                >
                  {plan.title}
                </h3>
                {plan.label && (
                  <span
                    className={cn(
                      "flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] uppercase",
                      ink ? "text-gilt-300" : "text-gilt-700 dark:text-gilt-300"
                    )}
                  >
                    <NovaStar className="h-2.5 w-2.5" />
                    {plan.label}
                  </span>
                )}
              </div>

              <p
                className={cn(
                  "mt-3 text-sm leading-relaxed",
                  ink ? "text-white/65" : "text-foreground-secondary"
                )}
              >
                {plan.description}
              </p>

              <div className="mt-8 flex flex-wrap items-baseline gap-x-2">
                <span
                  className={cn(
                    "font-display text-[3.25rem] leading-none tracking-[-0.02em] tabular-nums",
                    ink ? "text-ink-foreground" : "text-foreground"
                  )}
                >
                  {plan.price}
                </span>
                <span
                  className={cn(
                    "text-sm whitespace-nowrap",
                    ink ? "text-white/60" : "text-foreground-muted"
                  )}
                >
                  {p.currency} {plan.period}
                </span>
              </div>
              <p
                className={cn(
                  "mt-2 font-mono text-[11px] tracking-[0.04em]",
                  ink ? "text-white/50" : "text-foreground-muted"
                )}
              >
                {plan.billingDetails}
              </p>

              <Link
                href={plan.ctaHref}
                className={cn(
                  "group mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors",
                  ink
                    ? "bg-ink-foreground text-ink hover:bg-white"
                    : plan.tone === "gilt"
                      ? "bg-foreground text-background hover:bg-foreground/90"
                      : "bg-surface-elevated text-foreground hover:bg-surface-sunken"
                )}
              >
                {plan.cta}
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>

              <ul
                className={cn(
                  "mt-9 space-y-3.5 border-t pt-7",
                  ink ? "border-white/12" : "border-hairline"
                )}
              >
                {plan.features.map((feature) => (
                  <li key={feature.name} className="flex items-start gap-3 text-sm leading-snug">
                    {feature.included ? (
                      <Check
                        className={cn(
                          "mt-0.5 h-4 w-4 shrink-0",
                          ink ? "text-gilt-300" : "text-foreground"
                        )}
                        strokeWidth={1.8}
                      />
                    ) : (
                      <Minus
                        className={cn(
                          "mt-0.5 h-4 w-4 shrink-0",
                          ink ? "text-white/30" : "text-foreground-muted/60"
                        )}
                        strokeWidth={1.6}
                      />
                    )}
                    <span
                      className={cn(
                        feature.included
                          ? ink
                            ? "text-white/85"
                            : "text-foreground-secondary"
                          : ink
                            ? "text-white/35 line-through decoration-white/20"
                            : "text-foreground-muted/70"
                      )}
                    >
                      {feature.name}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}
