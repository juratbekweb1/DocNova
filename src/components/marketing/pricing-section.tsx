"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Crown,
  Gift,
  GraduationCap,
  Lock,
  Minus,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { cn, formatUzs } from "@/lib/utils";
import { useLanguage } from "@/components/providers/language-provider";
import { usePromo } from "@/hooks/use-promo";
import { NEW_YEAR_PROMO, PLAN_PRICES, planPrice } from "@/lib/billing/plan-prices";
import { useLandingCopy } from "./landing-i18n";
import styles from "./pricing-3d.module.css";

type DbPlan = {
  slug: string;
  priceYearly: number;
  priceMonthly: number;
};

type Tone = "free" | "pro" | "premium";

type Plan = {
  tone: Tone;
  title: string;
  description: string;
  price: number;
  /** Full price, shown struck through while the promo applies. */
  oldPrice?: number;
  period: string;
  note: React.ReactNode;
  listLabel: string;
  features: { name: string; included: boolean }[];
  cta: string;
  ctaHref: string;
  icon: React.ReactNode;
};

const DEFAULT_PRICES = {
  pro: { ...PLAN_PRICES.pro, works: 30 },
  premium: { ...PLAN_PRICES.premium, works: 100 },
};

/** Puts the first number of a feature line ("Oyiga 30 ta …") in bold. */
function highlightNumber(text: string) {
  const match = text.match(/\d[\d\s.,]*/);
  if (!match || match.index === undefined) return text;
  const end = match.index + match[0].trimEnd().length;
  return (
    <>
      {text.slice(0, match.index)}
      <strong>{text.slice(match.index, end)}</strong>
      {text.slice(end)}
    </>
  );
}

function tiltCard(event: React.MouseEvent<HTMLElement>, tone: Tone) {
  if (!window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  const lift = tone === "pro" ? "translateZ(40px) scale(1.03)" : "";
  card.style.transform = `${lift} rotateY(${x * 14}deg) rotateX(${-y * 10}deg) translateZ(30px)`;
}

export function PricingSection() {
  const { t } = useLanguage();
  const p = useLandingCopy().pricing;
  const [isYearly, setIsYearly] = useState(false);
  const [dbPlans, setDbPlans] = useState<DbPlan[]>([]);
  const { applies: promo } = usePromo();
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
          <strong>
            {formatUzs(fullPriceOf(slug))} {p.currency}
          </strong>{" "}
          {isYearly ? p.perYear : p.perMonth}
        </>
      );
    }
    return (
      <>
        {p.perWork}{" "}
        <strong>
          {formatUzs(monthly / DEFAULT_PRICES[slug].works)} {p.currency}
        </strong>
        {isYearly && ` · ${slug === "pro" ? p.yearlyPro : p.yearlyPremium}`}
      </>
    );
  };

  const plans: Plan[] = [
    {
      tone: "free",
      title: t.freePlan || "Bepul",
      description: t.freePlanDesc || "Asosiy imkoniyatlar bilan tanishish uchun.",
      price: 0,
      period: "",
      note: `${p.forever} · ${p.noCard}`,
      listLabel: p.included,
      features: [
        ...p.free.map((name) => ({ name, included: true })),
        ...p.freeMissing.map((name) => ({ name, included: false })),
      ],
      cta: p.startFree,
      ctaHref: "/register",
      icon: <GraduationCap className="h-7 w-7" strokeWidth={2} />,
    },
    {
      tone: "pro",
      title: t.proPlan || "Pro",
      description: t.proPlanDesc || "Har oy muntazam yozadigan talabalar uchun.",
      price: priceOf("pro"),
      oldPrice: promo ? fullPriceOf("pro") : undefined,
      period: isYearly ? p.perYear : p.perMonth,
      note: perWorkNote("pro"),
      listLabel: p.everyMonth,
      features: p.pro.map((name) => ({ name, included: true })),
      cta: p.choosePro,
      ctaHref: `/checkout?plan=pro&cycle=${cycle}`,
      icon: <Zap className="h-7 w-7" strokeWidth={2.2} />,
    },
    {
      tone: "premium",
      title: t.premiumPlan || "Premium",
      description: t.premiumPlanDesc || "Eng yuqori oylik limitlar.",
      price: priceOf("premium"),
      oldPrice: promo ? fullPriceOf("premium") : undefined,
      period: isYearly ? p.perYear : p.perMonth,
      note: perWorkNote("premium"),
      listLabel: p.everyMonth,
      features: p.premium.map((name) => ({ name, included: true })),
      cta: p.choosePremium,
      ctaHref: `/checkout?plan=premium&cycle=${cycle}`,
      icon: <Crown className="h-7 w-7" strokeWidth={2} />,
    },
  ];

  return (
    <section
      id="pricing"
      className="mx-auto w-full max-w-7xl scroll-mt-24 px-3 py-16 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className={styles.section}>
        <div aria-hidden="true">
          <div className={styles.stars} />
          <div className={cn(styles.orb, styles.orbGold)} />
          <div className={cn(styles.orb, styles.orbViolet)} />
          <div className={cn(styles.orb, styles.orbCyan)} />
          <div className={styles.ring} />
          <div className={cn(styles.ring, styles.ringInner)} />
        </div>

        <div className={styles.top}>
          <span className={styles.eyebrow}>
            <span className={styles.eyebrowDot} aria-hidden="true" />
            {p.eyebrow}
          </span>
          <h2 className={styles.title}>{p.title}</h2>
          <p className={styles.subtitle}>{p.subtitle}</p>

          {promo && (
            <div className={styles.promo}>
              <span className={styles.promoIcon} aria-hidden="true">
                <Gift className="h-6 w-6" strokeWidth={2.2} />
              </span>
              <div>
                <p className={styles.promoLabel}>{p.promoBadge}</p>
                <p className={styles.promoTitle}>{p.promoTitle}</p>
                <p className={styles.promoBody}>
                  {p.promoBody} {p.promoTokens}
                </p>
              </div>
            </div>
          )}

          <div role="radiogroup" aria-label={p.period} className={styles.toggle}>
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
                  className={cn(styles.toggleOption, active && styles.toggleActive)}
                >
                  {opt.label}
                  {opt.yearly && <span className={styles.discount}>−20%</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.stage}>
          {plans.map((plan) => (
            <article
              key={plan.tone}
              className={cn(styles.card, styles[plan.tone])}
              onMouseMove={(event) => tiltCard(event, plan.tone)}
              onMouseLeave={(event) => {
                event.currentTarget.style.transform = "";
              }}
            >
              {plan.tone === "pro" && <div className={styles.ribbon}>★ {p.mostPopular}</div>}
              <div className={styles.inner}>
                <div className={styles.object} aria-hidden="true">
                  <div className={styles.cube}>{plan.icon}</div>
                  <div className={styles.cubeShadow} />
                </div>

                <h3 className={styles.name}>{plan.title}</h3>
                <p className={styles.desc}>{plan.description}</p>

                {plan.oldPrice !== undefined && (
                  <p className={styles.oldPrice}>
                    <s>
                      {formatUzs(plan.oldPrice)} {p.currency}
                    </s>
                    <span className={styles.promoPercent}>−{NEW_YEAR_PROMO.percentOff}%</span>
                  </p>
                )}
                <div className={cn(styles.price, plan.oldPrice !== undefined && styles.pricePromo)}>
                  <span className={styles.amount}>{formatUzs(plan.price)}</span>
                  <span className={styles.period}>
                    {p.currency} {plan.period}
                  </span>
                </div>
                <p className={styles.note}>{plan.note}</p>

                <Link href={plan.ctaHref} className={styles.button}>
                  {plan.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <div className={styles.separator} />
                <p className={styles.listLabel}>{plan.listLabel}</p>
                <ul className={styles.list}>
                  {plan.features.map((feature, index) => (
                    <li
                      key={feature.name}
                      className={cn(styles.item, !feature.included && styles.itemOff)}
                      style={{ animationDelay: `${0.7 + index * 0.1}s` }}
                    >
                      <span className={styles.tick} aria-hidden="true">
                        {feature.included ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        ) : (
                          <Minus className="h-3.5 w-3.5" strokeWidth={3} />
                        )}
                      </span>
                      <span>{highlightNumber(feature.name)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>

        <div className={styles.trust}>
          <span className={styles.trustItem}>
            <Lock className="h-4 w-4 text-[#f7b955]" />
            <strong>{p.trustSecure}</strong> · Uzcard / Humo / Visa
          </span>
          <span className={styles.trustItem}>
            <Zap className="h-4 w-4 text-[#f7b955]" />
            <strong>{p.trustInstant}</strong> {p.trustInstantBody}
          </span>
          <span className={styles.trustItem}>
            <ShieldCheck className="h-4 w-4 text-[#f7b955]" />
            <strong>{p.trustCard}</strong> {p.trustCardBody}
          </span>
        </div>
      </div>
    </section>
  );
}
