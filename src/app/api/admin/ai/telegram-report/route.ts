import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/authz";
import { logAdminAction } from "@/lib/admin/audit";
import { sendAiReportToTelegram } from "@/lib/telegram-ai-report";
import { verifySharedSecret } from "@/lib/security/internal-secret";

function hasCronSecret(req: Request): boolean {
  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  return verifySharedSecret(bearer, process.env.CRON_SECRET);
}

async function send() {
  try {
    const result = await sendAiReportToTelegram();
    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("[TELEGRAM_AI_REPORT_API_ERROR]", error);
    return NextResponse.json(
      { error: "Telegramga hisobot yuborishda xatolik yuz berdi" },
      { status: 500 }
    );
  }
}

/** Manual send from the admin UI (SUPER_ADMIN) or a cron job with CRON_SECRET. */
export async function POST(req: Request) {
  if (hasCronSecret(req)) return send();

  const actor = await requireAdminApi(req, "SUPER_ADMIN");
  if (actor instanceof NextResponse) return actor;

  const response = await send();
  await logAdminAction({
    actor,
    action: "ADMIN_AI_REPORT_TELEGRAM_SEND",
    entityType: "AIDailyReport",
    entityId: "manual",
    metadata: { status: response.status },
  });
  return response;
}

/**
 * GET is for cron only. A browser GET carries the session cookie on cross-site navigation, so it
 * must never trigger a send for a signed-in admin.
 */
export async function GET(req: Request) {
  if (!hasCronSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return send();
}
