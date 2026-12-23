"use client";

import { useEffect, useState } from "react";
import { StarFir } from "@/components/holiday/star-fir";
import { useLandingCopy } from "@/components/marketing/landing-i18n";
import { NEW_YEAR_PROMO } from "@/lib/billing/plan-prices";

/** Real time left until the promo ends. Rendered only after the server said the promo applies. */
export function PromoCountdown() {
  const p = useLandingCopy().pricing;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const left = Math.max(0, Math.floor((NEW_YEAR_PROMO.endsAt.getTime() - now) / 1000));
  const parts = [
    [Math.floor(left / 86_400), p.days],
    [Math.floor(left / 3600) % 24, p.hours],
    [Math.floor(left / 60) % 60, p.minutes],
    [left % 60, p.seconds],
  ] as const;

  return (
    <div className="border-gilt/30 from-gilt/10 to-surface mt-6 flex items-center gap-4 rounded-[1.75rem] border bg-linear-120 to-55% p-5 sm:gap-7 sm:px-7">
      <StarFir className="w-20 shrink-0 sm:w-28" />
      <div>
        <p className="text-foreground text-lg font-bold">{p.promoBadge}</p>
        <p className="text-foreground-secondary text-sm">{p.promoEndsIn}</p>
        <div role="timer" className="mt-3 flex gap-3 sm:gap-5">
          {parts.map(([value, label]) => (
            <div key={label} className="min-w-10">
              <span className="block text-2xl leading-tight font-extrabold text-amber-700 tabular-nums sm:text-3xl dark:text-amber-200">
                {String(value).padStart(2, "0")}
              </span>
              <span className="text-foreground-muted text-xs">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
