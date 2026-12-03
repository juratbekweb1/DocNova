import { NextRequest, NextResponse } from "next/server";
import { docnovaAiBot } from "@/lib/telegram-docnova-ai";
import { verifySharedSecret } from "@/lib/security/internal-secret";
import { requireAdminApi } from "@/lib/admin/authz";
import { logAdminAction } from "@/lib/admin/audit";

export async function GET(req: NextRequest) {
  // Either the bot secret in a header (scripts) or a SUPER_ADMIN whose role is read from the
  // database. The secret is no longer accepted in the query string, where it would be logged.
  const isSecretAuthorized = verifySharedSecret(
    req.headers.get("x-admin-key"),
    process.env.DOCNOVA_AI_BOT_SECRET
  );

  let actor = null;
  if (!isSecretAuthorized) {
    const result = await requireAdminApi(req, "SUPER_ADMIN");
    if (result instanceof NextResponse) return result;
    actor = result;
  }

  try {
    if (!docnovaAiBot) {
      return NextResponse.json({ error: "DOCNOVA_AI_BOT_TOKEN sozlanmagan" }, { status: 500 });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://www.docnova.uz";
    const webhookUrl = `${appUrl}/api/telegram/docnova-ai/webhook`;
    const secret = process.env.DOCNOVA_AI_BOT_SECRET;

    await docnovaAiBot.api.setWebhook(webhookUrl, {
      secret_token: secret,
      allowed_updates: ["message", "callback_query"],
      drop_pending_updates: false,
    });

    const webhookInfo = await docnovaAiBot.api.getWebhookInfo();

    if (actor) {
      await logAdminAction({
        actor,
        action: "ADMIN_TELEGRAM_WEBHOOK_SETUP",
        entityType: "TelegramBot",
        entityId: "docnova-ai",
        metadata: { webhookUrl },
      });
    }

    return NextResponse.json({
      success: true,
      webhookUrl,
      webhookInfo,
    });
  } catch (err: unknown) {
    console.error("[SETUP_DOCNOVA_AI_WEBHOOK_ERR]", err);
    return NextResponse.json({ error: "Webhookni sozlashda xatolik yuz berdi" }, { status: 500 });
  }
}
