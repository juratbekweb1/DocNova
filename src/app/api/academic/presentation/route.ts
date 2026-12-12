import { aiFairShareGate, AiFairShareError } from "@/lib/ai/fair-share";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import {
  checkUserLimit,
  trackAIUsage,
  deductUserAiCredit,
  getUserSubscription,
} from "@/lib/limits";
import { generateGeminiJson, GeminiError } from "@/lib/gemini";
import { AI_UNAVAILABLE_MESSAGE } from "@/lib/academic/section-writer";
import { cleanImageQuery, findSlideImages, type SlideImage } from "@/lib/academic/slide-images";

// Gemini may take up to ~2 minutes for long decks with speaker notes.
export const maxDuration = 180;

/** Total time the AI may take across all attempts, leaving room for photos within maxDuration. */
const AI_TIME_BUDGET_MS = 150_000;
/** A new attempt is only started when at least this much of the budget is left. */
const MIN_ATTEMPT_MS = 30_000;
/** One temperature per attempt; each also makes a fresh request rather than a cached one. */
const ATTEMPT_TEMPERATURES = [0.2, 0.35, 0.5];

/** Failures a second attempt cannot fix: the user's AI budget, quota or a missing key. */
function isFinalAiError(error: unknown): boolean {
  if (error instanceof AiFairShareError) return true;
  return (
    error instanceof GeminiError && (error.code === "QUOTA_EXCEEDED" || error.code === "NO_API_KEY")
  );
}

export interface SlideItem {
  slideNumber: number;
  type:
    | "title"
    | "problem"
    | "goals"
    | "methodology"
    | "content"
    | "comparison"
    | "roadmap"
    | "conclusion"
    | "qa";
  title: string;
  subtitle?: string;
  badge?: string;
  bulletPoints: string[];
  speakerNotes: string;
  highlightMetric?: string;
  /** Short English search phrase for the slide photo (written by the AI). */
  imageQuery?: string;
  /** Topic-matching photo; missing when none was found. */
  image?: SlideImage;
}

export interface PresentationResponse {
  success: boolean;
  topic: string;
  style: "academic" | "modern" | "minimalist";
  slidesCount: number;
  language: string;
  slides: SlideItem[];
  generatedWith: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    durationMs: number;
  };
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  let userId: string | undefined;
  let plan = "FREE";

  try {
    const session = await getServerSession(authOptions).catch(() => null);
    userId = session?.user?.id;
    const fairShareBlock = await aiFairShareGate(userId, session?.user?.role);
    if (fairShareBlock) return fairShareBlock;

    // 1. Authentication & Quota Enforcement
    if (!userId) {
      return NextResponse.json(
        {
          error: "Avtorizatsiya talab etiladi",
          requireLogin: true,
          message:
            "Prezentatsiya va slaydlar generatoridan foydalanish uchun profilingizga kiring yoki ro'yxatdan o'ting.",
        },
        { status: 401 }
      );
    }

    const sub = await getUserSubscription(userId);
    plan = sub.plan;

    const limitCheck = await checkUserLimit(userId, "presentation");
    if (!limitCheck.allowed) {
      await trackAIUsage({
        userId,
        plan,
        feature: "PRESENTATION",
        status: "QUOTA_EXCEEDED",
        errorCode: "LIMIT_EXCEEDED",
      });
      return NextResponse.json(
        {
          error: "Limit reached",
          requireUpgrade: true,
          upgradeMessage:
            limitCheck.error ||
            "Prezentatsiya yaratish bo'yicha limitingiz tugadi. Pro yoki Premium tarifga o'ting.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      topic,
      sourceText = "",
      slidesCount = 10,
      style = "academic",
      language = "uz",
      presentationType = "defense",
    } = body;

    if (!topic || typeof topic !== "string" || topic.trim().length === 0) {
      return NextResponse.json({ error: "Mavzu kiritilishi shart." }, { status: 400 });
    }

    const parsedCount = Math.round(Number(slidesCount));
    const count = Math.min(
      Math.max(Number.isFinite(parsedCount) && parsedCount > 0 ? parsedCount : 10, 1),
      100
    );
    const cleanTopic = topic.trim();

    const prompt = `
Siz oliy ta'lim va ilmiy konferensiyalar uchun professional prezentatsiyalar (slaydlar) tayyorlovchi yetakchi ekspertsiz.
Quyidagi parametrlarga asosan akademik taqdimot (PowerPoint) slaydlar to'plamini tuzing:

MAVZU: "${cleanTopic}"
QO'SHIMCHA MATN / KURSER ISHI KONTENTI: ${sourceText ? `"${sourceText.slice(0, 3000)}"` : "Mavzu asosida to'liq ilmiy apparat bilan tuzilsin"}
SLAYDLAR SONI: ${count} ta slayd
DIZAYN USLUBI: ${style} (academic: qat'iy akademik, modern: zamonaviy texnologik, minimalist: lakonik aniq)
TAQDIMOT TURI: ${presentationType} (Himoya / Diplom ishi / Konferensiya)
TIL: ${language === "ru" ? "Rus tili" : language === "uz-cyrl" ? "O'zbek tili (kirill)" : language === "en" ? "Ingliz tili" : "O'zbek tili (lotin)"}

QAT'IY TALAB VA CHEKLOV (MAVZUGA 100% QAT'IY MOSLIK):
- Taqdimotdagi barcha ${count} ta slayd FAQAT VA FAQAT «${cleanTopic}» mavzusiga bag'ishlanishi shart!
- Har bir slayd sarlavhasi, 3-4 ta asosiy tezisi va ma'ruzachi nutqi (Speaker Notes) bevosita «${cleanTopic}»ning chuqur ilmiy va amaliy tahliliga bag'ishlansin.
- Hech qanday begona yoki mavzudan tashqari umumiy mavzularga chalg'ish qat'iyan man etiladi.

HAR BIR SLAYD UCHUN TALABLAR:
1. "slideNumber": 1 dan ${count} gacha ketma-ketlik.
2. "type": "title" (1-slayd), "problem" (2-slayd), "goals", "methodology", "content", "comparison", "roadmap", "conclusion", "qa" (oxirgi savol-javob slaydi).
3. "title": Qisqa va jarangdor ilmiy sarlavha (maksimal 7-9 so'z, «${cleanTopic}»ga bog'langan).
4. "subtitle": Kichik yo'naltiruvchi sarlavha yoki modul nomi.
5. "badge": Kichik toifa belgisi (masalan: "01 / Kirish", "Nazariy apparat", "Amaliy tahlil", "Tavsiyalar").
6. "bulletPoints": Aniq 3 yoki 4 ta asosiy tezis (har bir tezis bitta qatorda, ixcham va tushunarli, aniq ilmiy atamalar bilan).
7. "speakerNotes": Ma'ruzachi (talaba) ushbu slayd davomida komissiya oldida 1-1.5 daqiqa davomida so'zlaydigan to'liq, ravon nutq matni (Speaker Notes).
8. "highlightMetric": Muhim statistik ko'rsatkich yoki ilmiy natija xulosasi (masalan: "+28% samaradorlik", "100% GOST moslik", "3 ta asosiy yechim").
9. "imageQuery": Slayd uchun foto qidiruv so'zi — FAQAT INGLIZ TILIDA, 2-4 so'z, «${cleanTopic}» mavzusiga va shu slayd mazmuniga mos, suratga olish mumkin bo'lgan aniq narsa yoki joy (masalan: "solar power plant", "bank office customers", "students in classroom", "server room"). Mavhum so'zlar (strategy, analysis, concept, future, success) ishlatmang. Xulosa va savol-javob slaydlarida ham mavzuning asosiy obyektini yozing (masalan: "wind turbines sunset").

JAVOBNI FAQAT QUYIDAGI VALID JSON FORMATIDA BERING:
{
  "slides": [
    {
      "slideNumber": 1,
      "type": "title",
      "title": "${cleanTopic}",
      "subtitle": "Ilmiy-amaliy tadqiqot natijalari va takliflar",
      "badge": "Taqdimot",
      "bulletPoints": [
        "Tadqiqot maqsadi va dolzarbligi",
        "Amaliy tahliliy natijalar",
        "Ishlab chiqilgan tavsiyalar va yechimlar"
      ],
      "speakerNotes": "Hurmatli Davlat attestatsiya komissiyasi a'zolari! E'tiboringizga '${cleanTopic}' mavzusidagi ilmiy ishim taqdimotini havola etishga ijozat bergaysiz...",
      "highlightMetric": "2026-yil",
      "imageQuery": "university lecture hall"
    }
  ]
}
`;

    let generatedSlides: SlideItem[] | null = null;
    let modelUsed = "docnova-presentation-engine";
    let inputTokens = Math.ceil(prompt.length / 4);
    let outputTokens = 0;
    const status = "SUCCESS" as const;
    const errorCode: string | undefined = undefined;

    // The model sometimes returns broken JSON or no slides; try again (up to 3 times, within the
    // time budget) before telling the user the AI is busy.
    for (let attempt = 0; attempt < ATTEMPT_TEMPERATURES.length && !generatedSlides; attempt++) {
      const remainingMs = AI_TIME_BUDGET_MS - (Date.now() - startTime);
      if (attempt > 0 && remainingMs < MIN_ATTEMPT_MS) break;
      try {
        const res = await generateGeminiJson<{ slides: SlideItem[] }>(prompt, {
          temperature: ATTEMPT_TEMPERATURES[attempt],
          maxOutputTokens: 12288,
          timeoutMs: Math.min(AI_TIME_BUDGET_MS, Math.max(MIN_ATTEMPT_MS, remainingMs)),
          systemInstruction:
            "Siz oliy ta'lim va ilmiy konferensiyalar uchun professional slaydlar va ma'ruzachi nutqi (Speaker Notes) yozuvchi professsiz. Matn faqat berilgan mavzuga 100% qat'iy bog'langan bo'lsin. Faqat JSON formatida javob bering.",
        });

        if (res.data && Array.isArray(res.data.slides) && res.data.slides.length > 0) {
          generatedSlides = res.data.slides.map((s, idx) => ({
            slideNumber: idx + 1,
            type: (typeof s.type === "string" ? s.type : "content") as SlideItem["type"],
            title: typeof s.title === "string" ? s.title : `Slayd ${idx + 1}`,
            subtitle: typeof s.subtitle === "string" ? s.subtitle : undefined,
            badge: typeof s.badge === "string" ? s.badge : `0${idx + 1} / Modul`,
            bulletPoints: Array.isArray(s.bulletPoints)
              ? s.bulletPoints.map((b) => String(b))
              : ["Asosiy tezis va ilmiy asoslar"],
            speakerNotes:
              typeof s.speakerNotes === "string" && s.speakerNotes.trim().length > 0
                ? s.speakerNotes
                : "Hurmatli komissiya a'zolari! Ushbu slaydda keltirilgan ilmiy xulosalar va tahliliy natijalar mavzuning dolzarbligini amaliy jihatdan tasdiqlaydi.",
            highlightMetric: typeof s.highlightMetric === "string" ? s.highlightMetric : undefined,
            imageQuery: cleanImageQuery(s.imageQuery) || undefined,
          }));
          modelUsed = res.modelUsed;
          inputTokens = res.usage.promptTokenCount;
          outputTokens = res.usage.candidatesTokenCount;
        }
      } catch (geminiErr) {
        console.warn(`[GEMINI_PRESENTATION_FAILED] attempt ${attempt + 1}`, geminiErr);
        if (isFinalAiError(geminiErr)) break;
      }
    }

    if (!generatedSlides || generatedSlides.length === 0) {
      // No generic template slides and no charge: the user keeps the credit and retries.
      await trackAIUsage({
        userId,
        plan,
        feature: "PRESENTATION",
        provider: "gemini",
        status: "FAILED",
        requestDurationMs: Date.now() - startTime,
        errorCode: "AI_UNAVAILABLE_NO_CHARGE",
      });
      return NextResponse.json(
        { error: AI_UNAVAILABLE_MESSAGE, retryable: true, creditRefunded: false },
        { status: 503 }
      );
    }

    // One topic-matching photo per slide. Never blocks the deck: on any
    // failure the slides simply go out without photos.
    try {
      const images = await findSlideImages(
        generatedSlides.map((s) => s.imageQuery ?? ""),
        {
          fallbackQuery: generatedSlides[0]?.imageQuery || cleanTopic,
          pexelsApiKey: process.env.PEXELS_API_KEY || undefined,
        }
      );
      generatedSlides = generatedSlides.map((s, i) => {
        const image = images[i];
        return image ? { ...s, image } : s;
      });
    } catch (imageErr) {
      console.warn("[PRESENTATION_IMAGES_FAILED]", imageErr);
    }

    // Deduct user credits & record usage
    const duration = Date.now() - startTime;
    if (userId) {
      await deductUserAiCredit(userId);
    }

    await trackAIUsage({
      userId,
      plan,
      feature: "PRESENTATION",
      provider: "gemini",
      model: modelUsed,
      status,
      inputTokens,
      outputTokens,
      requestDurationMs: duration,
      errorCode,
    });

    return NextResponse.json({
      success: true,
      topic: cleanTopic,
      style,
      slidesCount: generatedSlides.length,
      language,
      slides: generatedSlides,
      generatedWith: modelUsed,
      usage: {
        inputTokens,
        outputTokens,
        durationMs: duration,
      },
    } satisfies PresentationResponse);
  } catch (error) {
    console.error("[GENERATE_PRESENTATION_ERROR]", error);
    return NextResponse.json(
      { error: "Prezentatsiya yaratishda xatolik yuz berdi." },
      { status: 500 }
    );
  }
}
