import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { NEW_YEAR_PROMO, isPromoActive } from "@/lib/billing/plan-prices";
import { isUserEligibleForPromo } from "@/lib/billing/promo-eligibility";

export const dynamic = "force-dynamic";

/**
 * Tells the pricing and checkout pages whether to show the promo price. A visitor who is not
 * signed in sees it because it is meant for every first purchase; the checkout route decides the
 * price that is really charged.
 */
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  if (!isPromoActive()) {
    return NextResponse.json({ active: false, applies: false }, { headers });
  }
  const session = await getServerSession(authOptions).catch(() => null);
  const userId = session?.user?.id;
  let applies = true;
  if (userId) {
    try {
      applies = await isUserEligibleForPromo(userId);
    } catch (error) {
      console.error("[PROMO_ELIGIBILITY_ERR]", error);
      applies = false;
    }
  }
  return NextResponse.json(
    {
      active: true,
      applies,
      percentOff: NEW_YEAR_PROMO.percentOff,
      endsAt: NEW_YEAR_PROMO.endsAt.toISOString(),
    },
    { headers }
  );
}
