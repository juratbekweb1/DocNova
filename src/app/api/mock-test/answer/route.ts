import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { getUserSubscription, trackAIUsage } from "@/lib/limits";
import { AiFairShareError, aiFairShareGate } from "@/lib/ai/fair-share";
import {
  gradeInterview,
  nextQuestion,
  openInterview,
  readAnswer,
  sealInterview,
} from "@/lib/ai/mock-interview";
import { INTERVIEW_QUESTIONS, MAX_ANSWER_CHARS } from "@/lib/mock-interview-config";

export const maxDuration = 60;

/**
 * Takes one answer and returns the next question, or the grade after the last one. The quota
 * was used when the interview started, so usage is recorded under its own feature name, for
 * cost reports only. The hourly fair-share budget still applies.
 */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized", requireLogin: true }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const answer = readAnswer(body?.answer);
    if (!answer) {
      return NextResponse.json(
        { error: `Javob yozing (ko'pi bilan ${MAX_ANSWER_CHARS} belgi).` },
        { status: 400 }
      );
    }
    const state = openInterview(body?.token, userId);
    if (!state) {
      return NextResponse.json(
        { error: "Suhbat muddati tugagan. Yangi suhbat boshlang.", code: "INTERVIEW_EXPIRED" },
        { status: 410 }
      );
    }

    const busy = await aiFairShareGate(userId, session.user.role);
    if (busy) return busy;

    const { plan } = await getUserSubscription(userId);
    const usage = { userId, plan, feature: "MOCK_TEST_ANSWER" };
    const isLast = state.turns.length + 1 >= INTERVIEW_QUESTIONS;
    const startedAt = Date.now();
    try {
      const step = isLast ? await gradeInterview(state, answer) : await nextQuestion(state, answer);
      await trackAIUsage({
        ...usage,
        status: "SUCCESS",
        model: step.modelUsed,
        inputTokens: step.usage.promptTokenCount,
        outputTokens: step.usage.candidatesTokenCount,
        requestDurationMs: Date.now() - startedAt,
      });
      return NextResponse.json(
        "result" in step
          ? { finished: true, result: step.result }
          : { finished: false, question: step.state.question, token: sealInterview(step.state) }
      );
    } catch (error) {
      if (error instanceof AiFairShareError) {
        return NextResponse.json({ error: error.message, code: error.code }, { status: 429 });
      }
      console.error("[MOCK_INTERVIEW_ANSWER_ERR]", error);
      await trackAIUsage({
        ...usage,
        status: "FAILED",
        errorCode: "API_ERROR",
        requestDurationMs: Date.now() - startedAt,
      });
      return NextResponse.json(
        { error: "AI hozir javob bermadi. Javobingiz saqlanib turibdi, qayta yuboring." },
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
