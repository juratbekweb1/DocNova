/**
 * Subscription prices and the New Year promo. Safe to import in the browser: no database here.
 * Token packs are priced in token-packs.ts and never discounted by this promo.
 */
export type PaidPlan = "pro" | "premium";
export type BillingCycle = "monthly" | "yearly";

export const PLAN_PRICES: Record<PaidPlan, Record<BillingCycle, number>> = {
  pro: { monthly: 39_000, yearly: 374_000 },
  premium: { monthly: 69_000, yearly: 662_000 },
};

/**
 * 50% off the first Pro or Premium purchase of people who register during the promo.
 * Times are Tashkent (+05:00). It ends when 10 January begins: 9 January is the last day.
 */
export const NEW_YEAR_PROMO = {
  percentOff: 50,
  startsAt: new Date("2026-12-22T00:00:00+05:00"),
  endsAt: new Date("2027-01-10T00:00:00+05:00"),
} as const;

export function isPromoActive(now: Date = new Date()): boolean {
  return now >= NEW_YEAR_PROMO.startsAt && now < NEW_YEAR_PROMO.endsAt;
}

export function qualifiesForPromo(
  user: { createdAt: Date; hasPaidSubscription: boolean },
  now: Date = new Date()
): boolean {
  return (
    isPromoActive(now) && user.createdAt >= NEW_YEAR_PROMO.startsAt && !user.hasPaidSubscription
  );
}

export function planPrice(plan: PaidPlan, cycle: BillingCycle, withPromo = false): number {
  const full = PLAN_PRICES[plan][cycle];
  return withPromo ? Math.round((full * (100 - NEW_YEAR_PROMO.percentOff)) / 100) : full;
}

/**
 * Plan bought with exactly this amount, at the full or the promo price. No dates are checked:
 * an invoice created during the promo may be paid after it ends. null for any other amount.
 */
export function planFromExactAmount(
  amount: number
): { plan: PaidPlan; cycle: BillingCycle } | null {
  for (const plan of ["pro", "premium"] as const) {
    for (const cycle of ["monthly", "yearly"] as const) {
      if (amount === planPrice(plan, cycle) || amount === planPrice(plan, cycle, true)) {
        return { plan, cycle };
      }
    }
  }
  return null;
}
