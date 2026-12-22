import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import {
  checkUserLimit,
  deductUserAiCredit,
  getUserSubscription,
  trackAIUsage,
} from "@/lib/limits";
import { AiFairShareError, aiFairShareGate } from "@/lib/ai/fair-share";
import { parseInterviewSetup, sealInterview, startInterview } from "@/lib/ai/mock-interview";

export const maxDuration = 60;

/** Starts a mock interview. This is the only step that counts against the mock_test quota. */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized", requireLogin: true }, { status: 401 });
    }

    const setup = parseInterviewSetup(await req.json().catch(() => null));
    if (!setup) {
      return NextResponse.json({ error: "Lavozimni kiriting." }, { status: 400 });
    }

    const busy = await aiFairShareGate(userId, session.user.role);
    if (busy) return busy;

    const { plan } = await getUserSubscription(userId);
    const usage = { userId, plan, feature: "MOCK_TEST" };

    const limit = await checkUserLimit(userId, "mock_test");
    if (!limit.allowed) {
      await trackAIUsage({ ...usage, status: "QUOTA_EXCEEDED", errorCode: "LIMIT_EXCEEDED" });
      return NextResponse.json(
        { error: limit.error, requireUpgrade: true, code: limit.code || "LIMIT_EXCEEDED" },
        { status: 403 }
      );
    }

    const startedAt = Date.now();
    try {
      const { state, modelUsed, usage: tokens } = await startInterview(userId, setup);
      const token = sealInterview(state);
      await deductUserAiCredit(userId, "mock_test");
      await trackAIUsage({
        ...usage,
        status: "SUCCESS",
        model: modelUsed,
        inputTokens: tokens.promptTokenCount,
        outputTokens: tokens.candidatesTokenCount,
        requestDurationMs: Date.now() - startedAt,
      });
      return NextResponse.json({ question: state.question, token });
    } catch (error) {
      if (error instanceof AiFairShareError) {
        return NextResponse.json({ error: error.message, code: error.code }, { status: 429 });
      }
      console.error("[MOCK_INTERVIEW_START_ERR]", error);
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
    console.error("[MOCK_INTERVIEW_ERR]", error);
    return NextResponse.json(
      { error: "Xatolik yuz berdi. Qayta urinib ko'ring." },
      { status: 500 }
    );
  }
}
