import { useSyncExternalStore } from "react";
import { isPromoActive } from "@/lib/billing/plan-prices";

const never = () => () => {};
const isHolidayNow = () => isPromoActive();

/** The New Year decorations live exactly as long as the New Year promo, then stop by themselves. */
export const useHoliday = () => useSyncExternalStore(never, isHolidayNow, () => false);
