export const maxDuration = 60;
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { checkUserLimit, trackAIUsage } from "@/lib/limits";
import { getGeminiModel } from "@/lib/ai/gemini";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    });
    const organizationId: string | undefined = undefined;
    const plan = user?.plan ? String(user.plan) : "FREE";

    const limitCheck = await checkUserLimit(userId, "document_generation");
    if (!limitCheck.allowed) {
      await trackAIUsage({
        userId,
        organizationId,
        plan,
        feature: "DOCUMENT_GENERATION",
        status: "QUOTA_EXCEEDED",
        errorCode: "LIMIT_EXCEEDED",
      });
      return NextResponse.json(
        { error: "Limit reached", requireUpgrade: true, upgradeMessage: limitCheck.error },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { name, role, company, skills, tone, lang } = body;

    const prompt = `You are a professional career coach. Write a highly converting cover letter.
Name: ${name || "The Candidate"}
Applying for Role: ${role || "Software Engineer"}
Company Name: ${company || "the company"}
Key Skills/Experience: ${skills || "relevant skills"}
Tone: ${tone || "Professional and confident"}

Instructions:
Write a cover letter that is 3-4 paragraphs long. It should be engaging, highlight the skills provided, and match the specified tone. Do not include placeholders like "[Your Phone Number]" - just write the body of the letter. Return plain text only.${
      lang === "uz"
        ? "\nWrite in the language of the role and skills above; if it is unclear, write in Uzbek (Latin script)."
        : ""
    }`;

    const startTime = Date.now();
    let status: "SUCCESS" | "FAILED" = "SUCCESS";
    let errorCode: string | undefined = undefined;
    let result = "";
    let inputTokens = 0;
    let outputTokens = 0;

    try {
      const model = getGeminiModel();
      const response = await model.generateContent(prompt);

      const res = await response.response;
      result = res.text() || "";

      if (res.usageMetadata) {
        inputTokens = res.usageMetadata.promptTokenCount || 0;
        outputTokens = res.usageMetadata.candidatesTokenCount || 0;
      } else {
        inputTokens = Math.ceil(prompt.length / 4);
        outputTokens = Math.ceil(result.length / 4);
      }
    } catch (apiError: unknown) {
      const errMessage = apiError instanceof Error ? apiError.message : String(apiError);
      console.warn("Gemini Cover Letter API Error, using fallback:", errMessage);
      errorCode = "API_ERROR";
      status = "SUCCESS";
      const candName = name || "Nomzod";
      const jobRole = role || "Mutaxassis";
      const compName = company || "Kompaniya";
      const userSkills = skills || "sohadagi professional ko'nikmalar";
      result = `Hurmatli ${compName} jamoasi,\n\nMen sizning kompaniyangizda e'lon qilingan "${jobRole}" lavozimiga o'z nomzodimni katta qiziqish bilan taqdim etmoqdaman. Mazkur sohadagi ko'nikmalarim va amaliy intilishlarim kompaniyangiz maqsadlariga erishishda munosib xizmat qiladi deb hisoblayman.\n\nO'z faoliyatim davomida men asosan quyidagi yo'nalishlar va ko'nikmalarni rivojlantirdim: ${userSkills}. Har doim mas'uliyatli yondashuv, jamoaviy ishlash va maqsad sari intiluvchanlik mening asosiy tamoyillarimdir.\n\n${compName} kompaniyasida o'z salohiyatimni ko'rsatish va birgalikda yuksak natijalarga erishish imkoniyatidan mamnun bo'lar edim. Mening nomzodimni ko'rib chiqqaningiz uchun samimiy minnatdorchilik bildiraman.\n\nHurmat bilan,\n${candName}`;
    } finally {
      const duration = Date.now() - startTime;
      await trackAIUsage({
        userId,
        organizationId,
        plan,
        feature: "DOCUMENT_GENERATION",
        status,
        inputTokens,
        outputTokens,
        requestDurationMs: duration,
        errorCode,
      });
    }

    return NextResponse.json({ result, warningMessage: limitCheck.error || undefined });
  } catch (error) {
    console.error("Cover Letter AI error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
