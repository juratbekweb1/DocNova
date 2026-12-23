import { prisma } from "@/lib/prisma";
import { PAID_TRANSACTION_STATUSES } from "@/lib/billing/payment-status";
import { isPromoActive } from "@/lib/billing/plan-prices";

/** Whether this user's next Pro/Premium purchase gets the promo price. */
export async function isUserEligibleForPromo(
  userId: string,
  now: Date = new Date()
): Promise<boolean> {
  if (!isPromoActive(now)) return false;
  // Token packs do not use up the discount. Old rows without an itemType are subscriptions.
  const paid = await prisma.transaction.findFirst({
    where: {
      userId,
      status: { in: [...PAID_TRANSACTION_STATUSES] },
      OR: [{ itemType: "SUBSCRIPTION" }, { itemType: null }],
    },
    select: { id: true },
  });
  return !paid;
}
