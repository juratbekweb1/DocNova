import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { isPromoActive } from "@/lib/billing/plan-prices";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const JUST_REGISTERED_MS = 60 * 60 * 1000;

/** Whether this user has just signed up (by email, Google or Telegram) during the New Year days. */
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const session = await getServerSession(authOptions).catch(() => null);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { createdAt: true },
    });
    const greet =
      isPromoActive() && !!user && Date.now() - user.createdAt.getTime() < JUST_REGISTERED_MS;
    return NextResponse.json({ greet }, { headers });
  } catch (error) {
    console.error("[GREETING_ERR]", error);
    return NextResponse.json({ error: "Unavailable" }, { status: 503, headers });
  }
}
