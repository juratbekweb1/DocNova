import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import { PLAN_LIMITS, getAllUserSectionLimits, resolveActiveTier } from "@/lib/limits";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [user, sections] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          plan: true,
          subscriptionEndDate: true,
          academicTokens: true,
        },
      }),
      getAllUserSectionLimits(session.user.id),
    ]);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Same rule and counter as checkUserLimit(userId, "chat"): monthly, from AIUsage.
    const plan = resolveActiveTier(user.plan, user.subscriptionEndDate);
    const limits = PLAN_LIMITS[plan];
    const now = new Date();
    const chatUsed = await prisma.aIUsage.count({
      where: {
        userId: session.user.id,
        feature: "CHAT",
        status: "SUCCESS",
        createdAt: { gte: new Date(now.getFullYear(), now.getMonth(), 1) },
      },
    });

    return NextResponse.json({
      plan,
      usage: chatUsed,
      limit: limits.chat,
      remaining: Math.max(0, limits.chat - chatUsed),
      academicTokens: Math.max(0, user.academicTokens ?? 3),
      sections,
    });
  } catch (error) {
    console.error("Usage API error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
