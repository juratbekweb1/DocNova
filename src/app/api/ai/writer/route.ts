import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { saveWork } from "@/lib/saved-works";
import { authOptions } from "@/lib/auth-options";
import { AiFairShareError, aiFairShareGate } from "@/lib/ai/fair-share";
import { withFastRetries } from "@/lib/ai/fast-retry";
import {
  looksProofread,
  MAX_WRITER_CHARS,
  WRITER_ACTIONS,
  writerInstruction,
} from "@/lib/ai/writer-prompts";
import { generateGeminiContent } from "@/lib/gemini";
import {
  checkUserLimit,
  deductUserAiCredit,
  getUserSubscription,
  trackAIUsage,
} from "@/lib/limits";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions).catch(() => null);
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json(
        {
          error: "AI vositalaridan foydalanish uchun hisobingizga kiring yoki ro'yxatdan o'ting.",
          requireLogin: true,
        },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const text = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (!text) {
      return NextResponse.json({ error: "Matn kiritilmadi" }, { status: 400 });
    }
    if (text.length > MAX_WRITER_CHARS) {
      return NextResponse.json(
        { error: `Matn juda uzun (ko'pi bilan ${MAX_WRITER_CHARS} belgi).` },
        { status: 400 }
      );
    }
    const action = WRITER_ACTIONS.find((name) => name === (body.action ?? "improve"));
    if (!action) {
      return NextResponse.json({ error: "Noma'lum amal" }, { status: 400 });
    }

    const busy = await aiFairShareGate(userId, session?.user?.role);
    if (busy) return busy;

    const { plan } = await getUserSubscription(userId);
    const usage = { userId, plan, feature: "REWRITE" };

    const limit = await checkUserLimit(userId, "rewrite");
    if (!limit.allowed) {
      await trackAIUsage({ ...usage, status: "QUOTA_EXCEEDED", errorCode: "LIMIT_EXCEEDED" });
      return NextResponse.json(
        {
          error: "Limit reached",
          requireUpgrade: true,
          upgradeMessage:
            limit.error ||
            "AI yozish bo'yicha oylik limitingiz tugadi. Pro yoki Premium tarifga o'ting.",
        },
        { status: 403 }
      );
    }

    const startedAt = Date.now();
    const systemInstruction = writerInstruction(action, {
      format: body.format,
      jobTitle: typeof body.jobTitle === "string" ? body.jobTitle.trim().slice(0, 100) : "",
      language: body.language,
      text,
    });
    const isLong = action === "write" || action === "expand";

    try {
      const {
        text: result,
        modelUsed,
        usage: tokens,
      } = await withFastRetries(
        async (options) => {
          const answer = await generateGeminiContent(text, {
            ...options,
            systemInstruction,
            temperature: action === "fix" ? 0 : 0.3,
            maxOutputTokens: 8192,
          });
          if (action === "fix" && !looksProofread(text, answer.text)) {
            throw new Error("WRITER_FIX_REWROTE_TEXT");
          }
          return answer;
        },
        isLong ? 30_000 : 15_000
      );

      await deductUserAiCredit(userId);
      await trackAIUsage({
        ...usage,
        status: "SUCCESS",
        model: modelUsed,
        inputTokens: tokens.promptTokenCount,
        outputTokens: tokens.candidatesTokenCount,
        requestDurationMs: Date.now() - startedAt,
      });
      // Only the essay page names a finished work; other pages ask for a piece of text.
      if (typeof body.essayTopic === "string" && body.essayTopic.trim()) {
        await saveWork({
          userId,
          kind: "essay",
          workType: "Akademik insho",
          topic: body.essayTopic,
          subject: typeof body.essaySubject === "string" ? body.essaySubject.slice(0, 200) : "",
          markdown: result,
        });
      }
      return NextResponse.json({ success: true, result, modelUsed });
    } catch (error) {
      if (error instanceof AiFairShareError) {
        return NextResponse.json({ error: error.message, code: error.code }, { status: 429 });
      }
      // No ready-made text in place of the answer, and nothing taken from the user's limit.
      console.error("[AI_WRITER_ERR]", error);
      await trackAIUsage({
        ...usage,
        status: "FAILED",
        errorCode: "API_ERROR",
        requestDurationMs: Date.now() - startedAt,
      });
      return NextResponse.json(
        { error: "AI hozir javob bermadi. Limitingiz sarflanmadi, qayta urinib ko'ring." },
        { status: 503 }
      );
    }
  } catch (error) {
    console.error("[AI_WRITER_ERR]", error);
    return NextResponse.json(
      { error: "Matnni qayta ishlashda xatolik yuz berdi" },
      { status: 500 }
    );
  }
}
