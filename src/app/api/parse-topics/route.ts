import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { GoogleGenAI, Type } from "@google/genai";
import { authOptions } from "@/lib/auth-options";
import { CANDIDATE_MODELS } from "@/lib/gemini";
import { getUserSubscription, trackAIUsage } from "@/lib/limits";
import { aiDemoRateLimiter } from "@/lib/security/rate-limiter";
import {
  extractBase64Image,
  MAX_TOPIC_IMAGE_BYTES,
  parseGeminiTopicsPayload,
  parseTopicsRequestSchema,
} from "@/lib/academic/topic-parser";
import { detectAcademicLanguage } from "@/lib/academic/topic-fidelity";
import {
  deleteUploadedStorageFile,
  downloadUploadedStorageFile,
} from "@/lib/storage/direct-upload-server";

export const maxDuration = 60;

// Same model chain as the rest of the student section first, then older vision models
// as a last resort. Every model here reads images.
const VISION_CANDIDATE_MODELS = Array.from(
  new Set(
    [
      process.env.GEMINI_VISION_MODEL?.trim(),
      ...CANDIDATE_MODELS,
      "gemini-3.1-flash-lite-preview",
      "gemini-3.1-flash-lite",
      "gemini-flash-latest",
    ].filter((model): model is string => Boolean(model))
  )
);
const GEMINI_VISION_MODEL = VISION_CANDIDATE_MODELS[0];
const PARSE_TIMEOUT_MS = 38_000;

function raceWithTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label}_TIMEOUT`));
    }, timeoutMs);
    Promise.resolve(promise).then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

const TOPIC_EXTRACTION_PROMPT = `Sen talabalar va akademik materiallar bo'yicha o'ta aniq OCR (rasmdan matn o'qish) va tuzilmalashtiruvchi AI yordamchisisan.
Yuklangan rasmni diqqat bilan tahlil qil (bu darslik sahifasi, daftar/konspekt rasmi, jadval, syllabus, mustaqil ish mavzulari ro'yxati, laboratoriya/amaliy topshiriq yoki imtihon bilet savollari bo'lishi mumkin).

MUTLAQ QOIDALAR (O'ZINGDAN TO'QIMA):
1. Rasmda yozilgan BARCHA mavzular, savollar, topshiriqlar yoki bandlarni yuqoridan pastga (ikki ustun bo'lsa chapdan o'ngga) qat'iy asl tartibda ANIQ va SO'ZMA-SO'Z o'qib chiq.
2. Mavzuning ASL TILI va ALIFBOSINI 100% saqla: O'zbek lotin -> lotinda ("uz"), Ўзбек кирилл -> кириллда ("uz-cyrl"), Русский -> русчада ("ru"), English -> inglizchada ("en"). Hech qachon tilni o'zgartirma yoki tarjima qilib yuborma.
3. Ilmiy atamalar, formulalar (masalan: E=mc², H₂SO₄, O(n log n)), yillar, PF/O'RQ hujjat raqamlari va shaxs/joy nomlarini o'zgartirmasdan aniq ko'chir.
4. QISQARUVCHISIZ SARLAVHA / JADVAL FILTRI:
   - Jadval sarlavhalari ("№", "T/r", "№ п/п", "Mavzu nomi", "Soat", "Sana", "Ball", "Izoh", "Imzo") yoki hujjat shapkasidagi texnik ma'lumotlarni ("Fakultet:", "Guruh:", "Talaba F.I.Sh.") alohida mavzu sifatida "topics" massiviga QO'SHMA!
   - Agar rasm tepasida fan nomi yozilgan bo'lsa (masalan: "Fan: Oliy matematika" yoki "Предмет: Физика"), uni alohida "subject" maydoniga yoz.
5. Har bir topilgan mavzu uchun:
   - "title": Mavzu sarlavhasi (raqami bilan bo'lsa raqamini saqla, masalan: "1. Kvant mexanikasi asoslari").
   - "content": FAQAT rasmda shu mavzu ostida yoki yonida ko'rsatilgan qo'shimcha matn, reja bandlari, shartlar, formulalar yoki soat/izohlar. AGAR rasmda faqat mavzular ro'yxati (qo'shimcha izohsiz sarlavhalar) berilgan bo'lsa, "content" maydonini BO'SH SATR ("") qoldir — o'zingdan reja yoki matn o'ylab topib to'ldirma!
6. Agar rasmda o'qib bo'ladigan birorta ham mavzu topilmasa, {"topics": []} qaytar.
7. Faqat toza JSON qaytar, boshqa izoh qo'shma.`;

export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  const session = await getServerSession(authOptions).catch(() => null);
  const userId = session?.user?.id;

  if (!userId) {
    const rateLimitResponse = await aiDemoRateLimiter.middlewareAsync(request);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "So'rov tanasi yaroqli JSON formatida emas" },
      { status: 400 }
    );
  }

  const parsedRequest = parseTopicsRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    const firstIssue = parsedRequest.error.issues[0]?.message || "Noto'g'ri so'rov ma'lumotlari";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const storageFile = parsedRequest.data.storageFile;
  let resolvedBase64 = "";
  let resolvedMimeType = parsedRequest.data.mimeType || "image/jpeg";

  if (storageFile) {
    try {
      const downloaded = await downloadUploadedStorageFile(storageFile, MAX_TOPIC_IMAGE_BYTES);
      resolvedBase64 = downloaded.buffer.toString("base64");
      resolvedMimeType =
        parsedRequest.data.mimeType || storageFile.mimeType || downloaded.mimeType || "image/jpeg";
    } catch (downloadErr) {
      await deleteUploadedStorageFile(storageFile);
      return NextResponse.json(
        {
          error:
            downloadErr instanceof Error
              ? downloadErr.message
              : "Bulutdan rasmni o'qishda xatolik yuz berdi.",
        },
        { status: 400 }
      );
    }
  }

  const rawImage = storageFile
    ? resolvedBase64
    : (parsedRequest.data.image ?? parsedRequest.data.imageBase64 ?? "");
  const imageResult = extractBase64Image(rawImage, resolvedMimeType);
  if (!imageResult.ok) {
    if (storageFile) {
      await deleteUploadedStorageFile(storageFile);
    }
    return NextResponse.json({ error: imageResult.error }, { status: imageResult.status });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY sozlanmagan. Server konfiguratsiyasini tekshiring." },
      { status: 503 }
    );
  }

  let userPlan = "FREE";
  if (userId) {
    try {
      const sub = await getUserSubscription(userId);
      userPlan = sub.plan;
    } catch {
      userPlan = "FREE";
    }
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const callVisionModel = (model: string, timeoutMs: number) =>
      raceWithTimeout(
        ai.models.generateContent({
          model,
          contents: [
            {
              inlineData: {
                mimeType: imageResult.mimeType,
                data: imageResult.data,
              },
            },
            {
              text: TOPIC_EXTRACTION_PROMPT,
            },
          ],
          config: {
            temperature: 0.05,
            maxOutputTokens: 8192,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                subject: {
                  type: Type.STRING,
                  description: "Rasmda ko'rsatilgan fan nomi (agar mavjud bo'lsa)",
                },
                language: {
                  type: Type.STRING,
                  description: "Asosiy hujjat tili: uz, uz-cyrl, ru yoki en",
                },
                topics: {
                  type: Type.ARRAY,
                  description: "Rasmdan ajratib olingan barcha mavzular ro'yxati",
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: {
                        type: Type.STRING,
                        description: "Rasmdagi aniq mavzu sarlavhasi",
                      },
                      content: {
                        type: Type.STRING,
                        description:
                          "Rasmda shu mavzu ostidagi matn/reja/formula (agar bo'lmasa bo'sh satr)",
                      },
                    },
                    required: ["title", "content"],
                  },
                },
              },
              required: ["topics"],
            },
          },
        }),
        timeoutMs,
        "PARSE_TOPICS"
      );

    const candidateModels = VISION_CANDIDATE_MODELS;

    let modelUsed = GEMINI_VISION_MODEL;
    let response;
    let lastError: unknown;

    for (let idx = 0; idx < candidateModels.length; idx++) {
      const candidate = candidateModels[idx];
      const elapsedMs = Date.now() - startedAt;
      const remainingMs = PARSE_TIMEOUT_MS - elapsedMs;
      if (remainingMs < 3_000) {
        break;
      }

      const isLast = idx === candidateModels.length - 1;
      // Leave enough budget for fast failover if a single Gemini model stalls or throws 503
      const perAttemptMs = isLast
        ? remainingMs
        : Math.min(idx === 0 ? 16_000 : 12_000, remainingMs);

      try {
        modelUsed = candidate;
        response = await callVisionModel(candidate, perAttemptMs);
        break;
      } catch (attemptErr) {
        lastError = attemptErr;
        console.warn(`[PARSE_TOPICS_MODEL_ERR] ${candidate}:`, attemptErr);
        const afterErrRemaining = PARSE_TIMEOUT_MS - (Date.now() - startedAt);
        if (afterErrRemaining < 4_000) {
          break;
        }
      }
    }

    if (!response) {
      throw lastError instanceof Error ? lastError : new Error("PARSE_TOPICS_TIMEOUT");
    }

    const rawText = response.text ?? "";
    const parsedTopics = parseGeminiTopicsPayload(rawText);
    const sampleCombined = parsedTopics.topics
      .slice(0, 5)
      .map((t) => `${t.title} ${t.content}`.trim())
      .join("\n");
    const resolvedLanguage =
      parsedTopics.language ??
      (sampleCombined ? detectAcademicLanguage(sampleCombined) : undefined);

    await trackAIUsage({
      userId,
      plan: userPlan,
      feature: "ACADEMIC_GENERATION",
      provider: "gemini",
      model: modelUsed,
      status: "SUCCESS",
      inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
      requestDurationMs: Date.now() - startedAt,
    });

    return NextResponse.json(
      {
        topics: parsedTopics.topics,
        ...(parsedTopics.subject ? { subject: parsedTopics.subject } : {}),
        ...(resolvedLanguage ? { language: resolvedLanguage } : {}),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[PARSE_TOPICS_ERROR]", error);
    const errorMessage = error instanceof Error ? error.message : "Noma'lum xatolik";
    const isTimeoutError = errorMessage.includes("PARSE_TOPICS_TIMEOUT");
    const isQuotaError =
      errorMessage.includes("429") ||
      errorMessage.toLowerCase().includes("quota") ||
      errorMessage.toLowerCase().includes("rate limit");
    const isUpstreamBusy =
      errorMessage.includes("503") ||
      errorMessage.toLowerCase().includes("unavailable") ||
      errorMessage.toLowerCase().includes("high demand") ||
      errorMessage.toLowerCase().includes("overloaded");

    await trackAIUsage({
      userId,
      plan: userPlan,
      feature: "ACADEMIC_GENERATION",
      provider: "gemini",
      model: GEMINI_VISION_MODEL,
      status: isQuotaError ? "RATE_LIMITED" : "FAILED",
      requestDurationMs: Date.now() - startedAt,
      errorCode: isTimeoutError
        ? "PARSE_TOPICS_TIMEOUT"
        : isQuotaError
          ? "GEMINI_RATE_LIMIT"
          : isUpstreamBusy
            ? "GEMINI_UNAVAILABLE"
            : "PARSE_TOPICS_ERROR",
    });

    return NextResponse.json(
      {
        error: isTimeoutError
          ? "Rasmni tahlil qilish vaqti tugadi. Iltimos, aniqroq yoki kichikroq rasm bilan qayta urinib ko'ring."
          : isQuotaError
            ? "AI xizmati vaqtincha band (limit oshdi). Bir necha soniyadan so'ng qayta urinib ko'ring."
            : isUpstreamBusy
              ? "AI xizmati hozir yuklama ostida band. Iltimos 5-10 soniyadan so'ng qayta urinib ko'ring."
              : "Rasmni tahlil qilishda xatolik yuz berdi. Iltimos qayta urinib ko'ring.",
      },
      { status: isTimeoutError ? 504 : isQuotaError ? 429 : isUpstreamBusy ? 503 : 500 }
    );
  } finally {
    if (storageFile) {
      await deleteUploadedStorageFile(storageFile);
    }
  }
}
