import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/authz";
import { logAdminAction } from "@/lib/admin/audit";
import { getDetailedAiReport, sendAiReportToTelegram } from "@/lib/telegram-ai-report";
import { verifySharedSecret } from "@/lib/security/internal-secret";
import { reconcilePendingPayx } from "@/lib/billing/payx";

function hasCronSecret(req: Request): boolean {
  // Header only: a secret in the query string ends up in access logs.
  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  return verifySharedSecret(bearer, process.env.CRON_SECRET);
}

// Vercel cron: "0 18 * * *" UTC == 23:00 Tashkent (UTC+5). Vercel sends GET with
// "Authorization: Bearer $CRON_SECRET". A SUPER_ADMIN can also trigger it by POST (?force=true).
async function handleDailyReport(req: Request) {
  try {
    const url = new URL(req.url);
    const force = url.searchParams.get("force") === "true";

    // Count PayX payments whose webhook never arrived before the day's figures are taken.
    await reconcilePendingPayx({ sinceHours: 24 * 7 });
    const summary = await getDetailedAiReport();
    const reportDateStr = summary.reportDateStr;
    const { today } = summary;

    const existing = await prisma.aIDailyReport.findUnique({
      where: { reportDate: reportDateStr },
    });
    if (existing && existing.telegramStatus === "SUCCESS" && !force) {
      return NextResponse.json({
        success: true,
        alreadySent: true,
        message: "Report already generated and sent for today.",
      });
    }

    const freeReqs = summary.planBreakdown.FREE?.requests ?? 0;
    const proReqs = summary.planBreakdown.PRO?.requests ?? 0;
    const premiumReqs = summary.planBreakdown.PREMIUM?.requests ?? 0;

    const record = existing
      ? await prisma.aIDailyReport.update({
          where: { id: existing.id },
          data: {
            totalRequests: today.totalRequests,
            successfulRequests: today.successful,
            failedRequests: today.failed,
            inputTokens: today.inputTokens,
            outputTokens: today.outputTokens,
            totalTokens: today.totalTokens,
            estimatedCostUsd: today.costUsd,
            estimatedCostUzs: today.costUzs,
            freeRequests: freeReqs,
            proRequests: proReqs,
            premiumRequests: premiumReqs,
          },
        })
      : await prisma.aIDailyReport.create({
          data: {
            reportDate: reportDateStr,
            totalRequests: today.totalRequests,
            successfulRequests: today.successful,
            failedRequests: today.failed,
            inputTokens: today.inputTokens,
            outputTokens: today.outputTokens,
            totalTokens: today.totalTokens,
            estimatedCostUsd: today.costUsd,
            estimatedCostUzs: today.costUzs,
            freeRequests: freeReqs,
            proRequests: proReqs,
            premiumRequests: premiumReqs,
            telegramStatus: "PENDING",
          },
        });

    try {
      await sendAiReportToTelegram();
      await prisma.aIDailyReport.update({
        where: { id: record.id },
        data: { telegramStatus: "SUCCESS", telegramSentAt: new Date(), errorCode: null },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await prisma.aIDailyReport.update({
        where: { id: record.id },
        data: { telegramStatus: "FAILED", errorCode: message },
      });
      return NextResponse.json({ error: "Telegram API error", details: message }, { status: 502 });
    }

    return NextResponse.json({
      success: true,
      reportDate: reportDateStr,
      message: "Report generated and sent to Telegram.",
    });
  } catch (error) {
    console.error("Daily Report Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

/** Cron only: a cookie-authenticated GET could be triggered by a cross-site link. */
export async function GET(req: Request) {
  if (!hasCronSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return handleDailyReport(req);
}

export async function POST(req: Request) {
  if (hasCronSecret(req)) return handleDailyReport(req);

  const actor = await requireAdminApi(req, "SUPER_ADMIN");
  if (actor instanceof NextResponse) return actor;

  const response = await handleDailyReport(req);
  await logAdminAction({
    actor,
    action: "ADMIN_AI_DAILY_REPORT_TRIGGER",
    entityType: "AIDailyReport",
    entityId: "manual",
    metadata: {
      force: new URL(req.url).searchParams.get("force") === "true",
      status: response.status,
    },
  });
  return response;
}
