"use client";

import React, { useState } from "react";
import Link from "next/link";
import { NovaStar } from "@/components/ui/nova-star";
import { cn, formatUzs } from "@/lib/utils";
import { useLanguage } from "@/components/providers/language-provider";
import { usePromo } from "@/hooks/use-promo";
import { NEW_YEAR_PROMO, PLAN_PRICES, planPrice } from "@/lib/billing/plan-prices";
import { useLandingCopy } from "./landing-i18n";

type DbPlan = {
  slug: string;
  priceYearly: number;
  priceMonthly: number;
};

type Plan = {
  slug: "free" | "pro" | "premium";
  title: string;
  description: string;
  price: number;
  /** Full price, shown struck through while the promo applies. */
  oldPrice?: number;
  period: string;
  note: React.ReactNode;
  /** The plan's lines; the first six state a limit each, in the order of `limits`. */
  lines: string[];
  cta: string;
  ctaHref: string;
};

const DAY_MS = 86_400_000;

const DEFAULT_PRICES = {
  pro: { ...PLAN_PRICES.pro, works: 30 },
  premium: { ...PLAN_PRICES.premium, works: 100 },
};

/** "Oyiga 30 ta prezentatsiya" → "30". landing-i18n.test.ts keeps these equal to PLAN_LIMITS. */
const limitOf = (line: string) => line.match(/\d+/)?.[0];

export function PricingSection() {
  const { t } = useLanguage();
  const p = useLandingCopy().pricing;
  const [isYearly, setIsYearly] = useState(false);
  const [dbPlans, setDbPlans] = useState<DbPlan[]>([]);
  const { applies: promo } = usePromo();
  const [openedAt] = useState(() => Date.now());
  const daysLeft = Math.max(1, Math.floor((NEW_YEAR_PROMO.endsAt.getTime() - openedAt) / DAY_MS));
  const cycle = isYearly ? "yearly" : "monthly";

  React.useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      fetch("/api/plans")
        .then((res) => res.json())
        .then((data) => {
          if (!active || !Array.isArray(data)) return;
          const pro = data.find((plan: DbPlan) => plan.slug === "pro");
          const premium = data.find((plan: DbPlan) => plan.slug === "premium");
          const matchesDefaults =
            (!pro ||
              (pro.priceMonthly === DEFAULT_PRICES.pro.monthly &&
                pro.priceYearly === DEFAULT_PRICES.pro.yearly)) &&
            (!premium ||
              (premium.priceMonthly === DEFAULT_PRICES.premium.monthly &&
                premium.priceYearly === DEFAULT_PRICES.premium.yearly));
          if (!matchesDefaults) setDbPlans(data);
        })
        .catch(() => {});
    }, 800);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const fullPriceOf = (slug: "pro" | "premium") => {
    const db = dbPlans.find((plan) => plan.slug === slug);
    const fallback = DEFAULT_PRICES[slug];
    if (isYearly) return db?.priceYearly ?? fallback.yearly;
    return db?.priceMonthly ?? fallback.monthly;
  };

  const priceOf = (slug: "pro" | "premium") =>
    promo ? planPrice(slug, cycle, true) : fullPriceOf(slug);

  const perWorkNote = (slug: "pro" | "premium") => {
    const price = priceOf(slug);
    const monthly = isYearly ? price / 12 : price;
    if (promo) {
      return (
        <>
          {p.promoNext}{" "}
          <span className="whitespace-nowrap">
            {formatUzs(fullPriceOf(slug))} {p.currency} {isYearly ? p.perYear : p.perMonth}
          </span>
        </>
      );
    }
    return (
      <>
        {p.perWork} {formatUzs(monthly / DEFAULT_PRICES[slug].works)} {p.currency}
        {isYearly && ` · ${slug === "pro" ? p.yearlyPro : p.yearlyPremium}`}
      </>
    );
  };

  const plans: Plan[] = [
    {
      slug: "free",
      title: t.freePlan || "Bepul",
      description: t.freePlanDesc || "Asosiy imkoniyatlar bilan tanishish uchun.",
      price: 0,
      period: "",
      note: `${p.forever} · ${p.noCard}`,
      lines: p.free,
      cta: p.startFree,
      ctaHref: "/register",
    },
    {
      slug: "pro",
      title: t.proPlan || "Pro",
      description: t.proPlanDesc || "Har oy muntazam yozadigan talabalar uchun.",
      price: priceOf("pro"),
      oldPrice: promo ? fullPriceOf("pro") : undefined,
      period: isYearly ? p.perYear : p.perMonth,
      note: perWorkNote("pro"),
      lines: p.pro,
      cta: p.choosePro,
      ctaHref: `/checkout?plan=pro&cycle=${cycle}`,
    },
    {
      slug: "premium",
      title: t.premiumPlan || "Premium",
      description: t.premiumPlanDesc || "Eng yuqori oylik limitlar.",
      price: priceOf("premium"),
      oldPrice: promo ? fullPriceOf("premium") : undefined,
      period: isYearly ? p.perYear : p.perMonth,
      note: perWorkNote("premium"),
      lines: p.premium,
      cta: p.choosePremium,
      ctaHref: `/checkout?plan=premium&cycle=${cycle}`,
    },
  ];

  return (
    <section
      id="pricing"
      className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 py-20 sm:px-8 sm:py-28 lg:px-10"
    >
      <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-display text-display-lg text-foreground max-w-[14em] text-balance">
            {p.title}
          </h2>
          <p className="text-foreground-secondary mt-4 max-w-xl leading-relaxed">{p.subtitle}</p>
        </div>

        <div
          role="radiogroup"
          aria-label={p.period}
          className="border-border bg-surface flex shrink-0 rounded-full border p-1"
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
                  "flex-1 rounded-full px-5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-foreground text-background"
                    : "text-foreground-secondary hover:text-foreground"
                )}
              >
                {opt.label}
                {opt.yearly && (
                  <span className={cn("ml-1.5", !active && "text-gilt-700 dark:text-gilt-300")}>
                    −20%
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {promo && (
        <div className="border-gilt/30! bg-gilt/5 text-foreground-secondary mt-8 flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-[0.9375rem] sm:items-center sm:px-5">
          <NovaStar className="text-gilt mt-0.5 h-4 w-4 shrink-0 sm:mt-0" />
          <div className="flex-1 sm:flex sm:items-center sm:justify-between sm:gap-6">
            <p>
              <strong className="text-foreground font-semibold">
                {p.promoBadge}: {p.promoTitle}.
              </strong>{" "}
              {p.promoTokens}
            </p>
            <p className="text-gilt-700 dark:text-gilt-300 mt-1 font-semibold whitespace-nowrap sm:mt-0">
              {p.daysLeft.replace("{n}", String(daysLeft))}
            </p>
          </div>
        </div>
      )}

      {/* "!" on border colours: globals.css sets one on every element, outside the layers. */}
      {/* Rows are shared (subgrid), so prices, buttons and limits line up across the cards. */}
      <div className="mt-5 grid gap-4 lg:grid-cols-3 lg:grid-rows-[repeat(4,auto)] lg:gap-x-5 lg:gap-y-0">
        {plans.map((plan) => {
          const featured = plan.slug === "pro";
          return (
            <article
              key={plan.slug}
              className={cn(
                "bg-surface flex flex-col gap-5 rounded-3xl border p-6 transition-[border-color,translate] duration-300 sm:p-7 lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:hover:-translate-y-1",
                featured
                  ? "border-gilt/60! from-gilt/10 order-first bg-linear-to-b to-transparent to-45% lg:order-none"
                  : "border-border hover:border-border-strong!"
              )}
            >
              <div>
                <div className="flex min-h-7 items-center justify-between gap-3">
                  <h3 className="text-foreground text-xl font-semibold tracking-tight">
                    {plan.title}
                  </h3>
                  {featured && (
                    <span className="border-gilt/40! text-gilt-700 dark:text-gilt-300 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap">
                      {p.mostPopular}
                    </span>
                  )}
                </div>
                <p className="text-foreground-secondary mt-2 text-sm leading-relaxed">
                  {plan.description}
                </p>
              </div>

              <div className="lg:self-end">
                {plan.oldPrice !== undefined && (
                  <s className="text-foreground-muted decoration-gilt text-[0.9375rem]">
                    {formatUzs(plan.oldPrice)} {p.currency}
                  </s>
                )}
                <p className="text-foreground text-[2.75rem] leading-tight font-bold tracking-tighter whitespace-nowrap tabular-nums lg:text-4xl xl:text-[2.75rem]">
                  {formatUzs(plan.price)}
                  <span className="text-foreground-secondary ml-2 text-[0.9375rem] font-normal tracking-normal">
                    {p.currency} {plan.period}
                  </span>
                </p>
                <p className="text-foreground-muted mt-1 text-[13px] lg:min-h-10">{plan.note}</p>
              </div>

              <Link
                href={plan.ctaHref}
                className={cn(
                  "flex h-12 items-center justify-center rounded-2xl px-4 text-[0.9375rem] font-semibold transition-colors",
                  featured
                    ? "bg-[#f0b65a] text-[#1a1206] hover:bg-[#f5c679]"
                    : "border-border-strong/60! text-foreground hover:bg-surface-elevated border"
                )}
              >
                {plan.cta}
              </Link>

              <div className="border-border border-t pt-5">
                <p className="text-foreground-muted text-[13px]">{p.everyMonth}</p>
                <dl className="mt-1.5 text-[0.9375rem]">
                  {p.limits.map((label, i) => (
                    <div key={label} className="flex justify-between gap-3 py-1.5">
                      <dt className="text-foreground-secondary">{label}</dt>
                      <dd
                        className={cn(
                          "font-semibold whitespace-nowrap tabular-nums",
                          featured ? "text-gilt-700 dark:text-gilt-300" : "text-foreground"
                        )}
                      >
                        {limitOf(plan.lines[i])}
                        {/* The free academic papers are a one-time gift, not a monthly limit. */}
                        {plan.slug === "free" && i === 0 && ` (${p.once})`}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </article>
          );
        })}
      </div>

      <div className="text-foreground-muted mt-7 space-y-3 text-center text-sm">
        <p>{p.pro[6]}</p>
        <ul className="flex flex-wrap justify-center gap-x-8 gap-y-1.5">
          <li>Uzcard, Humo, Visa</li>
          <li>
            {p.trustInstant} {p.trustInstantBody}
          </li>
          <li>
            {p.trustCard} {p.trustCardBody}
          </li>
        </ul>
      </div>
    </section>
  );
}
