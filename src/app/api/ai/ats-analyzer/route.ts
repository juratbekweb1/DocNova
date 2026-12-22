import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import xss from "xss";
import { z } from "zod";
import { AiFairShareError, aiFairShareGate } from "@/lib/ai/fair-share";
import { analyzeResume } from "@/lib/ai/resume-analysis";
import { authOptions } from "@/lib/auth-options";
import { checkUserLimit, getUserSubscription, trackAIUsage } from "@/lib/limits";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60;

const bodySchema = z.object({
  resumeText: z.string().trim().min(10).max(50000),
  jobDescription: z.string().trim().max(20000).optional().default(""),
  lang: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json(
        {
          error: "Rezyumeni tekshirish uchun hisobingizga kiring yoki ro'yxatdan o'ting.",
          requireLogin: true,
        },
        { status: 401 }
      );
    }

    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Rezyume matni juda qisqa yoki juda uzun.", code: "BAD_TEXT" },
        { status: 400 }
      );
    }
    const { resumeText, jobDescription, lang } = parsed.data;

    const busy = await aiFairShareGate(userId, session?.user?.role);
    if (busy) return busy;
    const { plan } = await getUserSubscription(userId);

    const limit = await checkUserLimit(userId, "resume_analysis");
    if (!limit.allowed) {
      await trackAIUsage({
        userId,
        plan,
        feature: "RESUME_ANALYSIS",
        status: "QUOTA_EXCEEDED",
        errorCode: "LIMIT_EXCEEDED",
      });
      return NextResponse.json(
        {
          error: "Limit reached",
          requireUpgrade: true,
          upgradeMessage: limit.error,
          code: limit.code,
        },
        { status: 403 }
      );
    }

    const startedAt = Date.now();
    const track = (usage: Partial<Parameters<typeof trackAIUsage>[0]>) =>
      trackAIUsage({
        userId,
        plan,
        feature: "RESUME_ANALYSIS",
        requestDurationMs: Date.now() - startedAt,
        ...usage,
      } as Parameters<typeof trackAIUsage>[0]);

    try {
      const { analysis, modelUsed, usage } = await analyzeResume(resumeText, jobDescription, lang);
      if (!analysis) {
        await track({ status: "FAILED", errorCode: "NOT_A_RESUME" });
        return NextResponse.json(
          { error: "Bu matn rezyumega o'xshamaydi.", code: "NOT_A_RESUME" },
          { status: 422 }
        );
      }

      await track({
        status: "SUCCESS",
        model: modelUsed,
        inputTokens: usage.promptTokenCount,
        outputTokens: usage.candidatesTokenCount,
      });
      const { overallScore, keywordScore, formatScore, completenessScore } = analysis;
      // The result is ready; a failed history record must not take it away from the user.
      await prisma.atsAnalysis
        .create({
          data: {
            userId,
            resumeText: xss(resumeText),
            jobDescription: xss(jobDescription),
            overallScore,
            keywordScore,
            formatScore,
            completenessScore,
            feedback: { ...analysis },
          },
        })
        .catch((error) => console.error("[ATS_ANALYZER_SAVE_ERROR]", error));
      return NextResponse.json({ success: true, ...analysis });
    } catch (error) {
      if (error instanceof AiFairShareError) {
        return NextResponse.json({ error: error.message, code: error.code }, { status: 429 });
      }
      // No made-up score in place of the answer, and nothing taken from the user's limit.
      console.error("[ATS_ANALYZER_ERROR]", error);
      await track({ status: "FAILED", errorCode: "API_ERROR" });
      return NextResponse.json(
        {
          error: "AI hozir javob bermadi. Limitingiz sarflanmadi, qayta urinib ko'ring.",
          code: "AI_FAILED",
        },
        { status: 503 }
      );
    }
  } catch (error) {
    console.error("[ATS_ANALYZER_ERROR]", error);
    return NextResponse.json({ error: "Tekshirishda xatolik yuz berdi." }, { status: 500 });
  }
}
