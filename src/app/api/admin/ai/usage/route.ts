import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/authz";
import { getDetailedAiReport } from "@/lib/telegram-ai-report";

const RANGE_DAYS: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90 };
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 200;

export async function GET(req: Request) {
  const actor = await requireAdminApi(req, "ADMIN");
  if (actor instanceof NextResponse) return actor;

  try {
    const { searchParams } = new URL(req.url);
    const days = RANGE_DAYS[searchParams.get("range") ?? ""] ?? 30;
    const requestedLimit = Number(searchParams.get("limit"));
    const take =
      Number.isInteger(requestedLimit) && requestedLimit > 0
        ? Math.min(requestedLimit, MAX_LIMIT)
        : DEFAULT_LIMIT;

    const dateGte = new Date();
    dateGte.setDate(dateGte.getDate() - days);

    const [usages, detailedSummary] = await Promise.all([
      // Bounded and without contact details: this endpoint is open to ADMIN as well.
      prisma.aIUsage.findMany({
        where: { createdAt: { gte: dateGte } },
        select: {
          id: true,
          plan: true,
          feature: true,
          provider: true,
          model: true,
          status: true,
          inputTokens: true,
          outputTokens: true,
          totalTokens: true,
          estimatedCostUsd: true,
          requestDurationMs: true,
          errorCode: true,
          createdAt: true,
          user: { select: { id: true, name: true, plan: true } },
        },
        orderBy: { createdAt: "desc" },
        take,
      }),
      getDetailedAiReport(),
    ]);

    return NextResponse.json({
      success: true,
      usages,
      summary: detailedSummary,
    });
  } catch (error: unknown) {
    console.error("AI Usage API Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
