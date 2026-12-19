export const maxDuration = 60;
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { AiFairShareError, aiFairShareGate } from "@/lib/ai/fair-share";
import { AI_PROMPTS } from "@/lib/ai/prompts";
import { MAX_CHAT_MESSAGE_CHARS, toChatTurns } from "@/lib/ai/chat-turns";
import { streamGeminiChat, type GeminiChatStream } from "@/lib/gemini";
import {
  checkUserLimit,
  deductUserAiCredit,
  getUserSubscription,
  trackAIUsage,
} from "@/lib/limits";

const NO_USAGE = {
  promptTokenCount: 0,
  candidatesTokenCount: 0,
  totalTokenCount: 0,
  durationMs: 0,
};

/**
 * AI Chat: answers a signed-in user's question as plain text, streamed as it is written.
 * The browser sends the whole conversation each time, so the model keeps its context.
 * One answered question counts as one "chat" use (monthly plan limit, AIUsage feature CHAT).
 */
export async function POST(req: Request) {
  const startTime = Date.now();
  let userId: string | undefined;
  let plan = "FREE";

  try {
    const session = await getServerSession(authOptions).catch(() => null);
    userId = session?.user?.id;
    const fairShareBlock = await aiFairShareGate(userId, session?.user?.role);
    if (fairShareBlock) return fairShareBlock;

    if (!userId) {
      return NextResponse.json(
        {
          error: "Avtorizatsiya talab etiladi",
          requireLogin: true,
          message: "AI Chat'dan foydalanish uchun profilingizga kiring yoki ro'yxatdan o'ting.",
        },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const turns = toChatTurns(body?.messages);
    if (!turns) {
      return NextResponse.json(
        { error: `Xabar bo'sh yoki juda uzun (ko'pi bilan ${MAX_CHAT_MESSAGE_CHARS} belgi).` },
        { status: 400 }
      );
    }

    const sub = await getUserSubscription(userId);
    plan = sub.plan;

    const limitCheck = await checkUserLimit(userId, "chat");
    if (!limitCheck.allowed) {
      await trackAIUsage({
        userId,
        plan,
        feature: "CHAT",
        status: "QUOTA_EXCEEDED",
        errorCode: limitCheck.code || "LIMIT_EXCEEDED",
      });
      return NextResponse.json(
        {
          error: "Limit reached",
          requireUpgrade: true,
          upgradeMessage:
            limitCheck.error ||
            "AI Chat bo'yicha oylik limitingiz tugadi. Pro yoki Premium tarifga o'ting.",
        },
        { status: 403 }
      );
    }

    let started: GeminiChatStream;
    try {
      started = await streamGeminiChat(turns, {
        systemInstruction: AI_PROMPTS.STUDY_CHAT_SYSTEM,
        signal: req.signal,
      });
    } catch (err) {
      if (err instanceof AiFairShareError) {
        return NextResponse.json(
          { error: err.message, code: err.code },
          { status: 429, headers: { "Retry-After": String(err.retryAfterSec) } }
        );
      }
      console.error("[AI_CHAT_START_ERROR]", err);
      await trackAIUsage({
        userId,
        plan,
        feature: "CHAT",
        status: "FAILED",
        requestDurationMs: Date.now() - startTime,
        errorCode: "AI_UNAVAILABLE",
      });
      return NextResponse.json(
        { error: "AI hozir band. Bir ozdan keyin qayta urinib ko'ring." },
        { status: 503 }
      );
    }

    const { modelUsed, chunks } = started;
    const chatUserId = userId;
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let answered = false;
        try {
          let next = await chunks.next();
          while (!next.done) {
            answered = true;
            controller.enqueue(encoder.encode(next.value));
            next = await chunks.next();
          }
          const usage = next.value;
          if (answered) await deductUserAiCredit(chatUserId, "chat");
          await trackAIUsage({
            userId: chatUserId,
            plan,
            feature: "CHAT",
            model: modelUsed,
            status: answered ? "SUCCESS" : "FAILED",
            inputTokens: usage.promptTokenCount,
            outputTokens: usage.candidatesTokenCount,
            requestDurationMs: Date.now() - startTime,
            errorCode: answered ? undefined : "EMPTY_RESPONSE",
          });
          if (!answered) {
            controller.enqueue(
              encoder.encode(
                "Kechirasiz, bu savolga javob bera olmadim. Savolni boshqacha yozib ko'ring."
              )
            );
          }
          controller.close();
        } catch (err) {
          // The model stopped mid-answer, or the browser went away: free the user's AI slot.
          await chunks.return(NO_USAGE).catch(() => undefined);
          console.error("[AI_CHAT_STREAM_ERROR]", err);
          await trackAIUsage({
            userId: chatUserId,
            plan,
            feature: "CHAT",
            model: modelUsed,
            status: "FAILED",
            requestDurationMs: Date.now() - startTime,
            errorCode: "STREAM_INTERRUPTED",
          });
          try {
            controller.error(err);
          } catch {
            /* already closed by the browser */
          }
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
        "X-Accel-Buffering": "no",
        "X-Chat-Remaining": limitCheck.unlimited
          ? "unlimited"
          : String(Math.max(0, limitCheck.remaining - 1)),
      },
    });
  } catch (err) {
    console.error("[AI_CHAT_ERROR]", err);
    if (userId) {
      await trackAIUsage({
        userId,
        plan,
        feature: "CHAT",
        status: "FAILED",
        requestDurationMs: Date.now() - startTime,
        errorCode: "INTERNAL_ERROR",
      });
    }
    return NextResponse.json({ error: "Ichki server xatosi" }, { status: 500 });
  }
}
