import { aiFairShareGate, AiFairShareError } from "@/lib/ai/fair-share";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { saveWork } from "@/lib/saved-works";
import { authOptions } from "@/lib/auth-options";
import {
  checkUserLimit,
  trackAIUsage,
  deductUserAiCredit,
  getUserSubscription,
} from "@/lib/limits";
import { CANDIDATE_MODELS, generateGeminiJson, GeminiError } from "@/lib/gemini";
import { AI_UNAVAILABLE_MESSAGE } from "@/lib/academic/section-writer";
import { cleanImageQuery, findSlideImages } from "@/lib/academic/slide-images";
import { generateSlideImages } from "@/lib/academic/slide-ai-images";
import { normalizeSlide } from "@/lib/academic/deck/normalize";
import { slideUsesPhoto } from "@/lib/academic/deck/layout";
import {
  buildOutlinePrompt,
  buildSlidesPrompt,
  fallbackOutline,
  normalizeOutline,
  slidesOf,
  type DeckPromptInput,
  type OutlineSlide,
} from "@/lib/academic/deck/prompt";
import type { PresentationStyle, SlideItem } from "@/lib/academic/deck/types";

export type { SlideItem } from "@/lib/academic/deck/types";

// Gemini may take up to ~2 minutes for long decks with speaker notes.
export const maxDuration = 180;

/** Total time the AI may take across all attempts, leaving room for photos within maxDuration. */
const AI_TIME_BUDGET_MS = 150_000;
/** A new attempt is only started when at least this much of the budget is left. */
const MIN_ATTEMPT_MS = 30_000;
/** One temperature per attempt; each also makes a fresh request rather than a cached one. */
const ATTEMPT_TEMPERATURES = [0.2, 0.35, 0.5, 0.3, 0.45, 0.25];
/**
 * The first attempts stay on the primary (fast) model: it writes a 6-slide batch in ~20 s,
 * while the fallback model needs ~100 s for the same batch, which used to run the whole deck
 * out of time after one short "503 high demand" spike. Only the last attempt may fall back.
 */
const PRIMARY_ONLY_ATTEMPTS = ATTEMPT_TEMPERATURES.length - 1;
/** Primary-model attempt time: ~10 s plus the time to write the reply (~6 ms a token). */
const primaryTimeoutMs = (maxOutputTokens: number) =>
  Math.min(90_000, Math.max(45_000, 10_000 + maxOutputTokens * 6));
/**
 * Pause before each retry, so a demand spike can pass. "503 high demand" replies come back at
 * once and cost nothing, so several spaced retries fit in the time budget (none in unit tests).
 */
const retryDelayMs = (attempt: number) =>
  process.env.VITEST || attempt === 0 ? 0 : attempt * 2_000 + Math.random() * 1_000;
/** Slides written per AI call; batches run in parallel. Big decks (50, 100 slides) use
 * bigger batches and more of them at once, or they would not finish in time. */
const batchPlan = (count: number) =>
  count > 30 ? { size: 10, parallel: 6 } : { size: 6, parallel: 4 };
const MAX_TOPIC_CHARS = 400;
/** Share of slides that may fall back to the outline before the whole deck counts as failed. */
const MAX_MISSING_SHARE = 0.25;

const SYSTEM_INSTRUCTION =
  "Siz oliy ta'lim uchun professional ilmiy taqdimotlar tayyorlovchi ekspertsiz. Matn faqat berilgan mavzuga 100% qat'iy bog'langan, ixcham va aniq bo'lsin. Faqat JSON formatida javob bering.";

/** Failures a second attempt cannot fix: the user's AI budget, quota or a missing key. */
function isFinalAiError(error: unknown): boolean {
  if (error instanceof AiFairShareError) return true;
  return (
    error instanceof GeminiError && (error.code === "QUOTA_EXCEEDED" || error.code === "NO_API_KEY")
  );
}

class FinalAiError extends Error {}

export interface PresentationResponse {
  success: boolean;
  topic: string;
  style: PresentationStyle;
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

interface Tally {
  inputTokens: number;
  outputTokens: number;
  modelUsed: string;
}

/**
 * One JSON request with up to six attempts (a new temperature each time, so
 * a retry is never the cached broken reply). Returns null when every attempt
 * failed; throws FinalAiError when retrying cannot help.
 */
async function requestJson<T>(
  prompt: string,
  maxOutputTokens: number,
  startTime: number,
  tally: Tally,
  isValid: (data: T) => boolean,
  label: string
): Promise<T | null> {
  for (let attempt = 0; attempt < ATTEMPT_TEMPERATURES.length; attempt++) {
    const delay = retryDelayMs(attempt);
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    const remainingMs = AI_TIME_BUDGET_MS - (Date.now() - startTime);
    if (attempt > 0 && remainingMs < MIN_ATTEMPT_MS) break;
    const primaryOnly = attempt < PRIMARY_ONLY_ATTEMPTS && CANDIDATE_MODELS.length > 1;
    const budgetMs = Math.min(AI_TIME_BUDGET_MS, Math.max(MIN_ATTEMPT_MS, remainingMs));
    try {
      const res = await generateGeminiJson<T>(prompt, {
        temperature: ATTEMPT_TEMPERATURES[attempt],
        maxOutputTokens,
        timeoutMs: primaryOnly ? Math.min(budgetMs, primaryTimeoutMs(maxOutputTokens)) : budgetMs,
        systemInstruction: SYSTEM_INSTRUCTION,
        ...(primaryOnly ? { models: [CANDIDATE_MODELS[0]] } : {}),
      });
      tally.inputTokens += res.usage.promptTokenCount;
      tally.outputTokens += res.usage.candidatesTokenCount;
      tally.modelUsed = res.modelUsed;
      if (res.data && isValid(res.data)) return res.data;
    } catch (err) {
      console.warn(`[GEMINI_PRESENTATION_FAILED] ${label} attempt ${attempt + 1}`, err);
      if (isFinalAiError(err)) throw new FinalAiError();
    }
  }
  return null;
}

/** Runs `tasks` with at most `limit` in flight. */
async function runLimited<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, tasks.length) }, async () => {
    while (next < tasks.length) {
      const i = next++;
      results[i] = await tasks[i]();
    }
  });
  await Promise.all(workers);
  return results;
}

function hasSlides(data: unknown): boolean {
  return (slidesOf(data)?.length ?? 0) > 0;
}

const VISUAL_KEYS = ["chart", "table", "steps", "stats", "timeline", "compare", "pyramid"] as const;

/**
 * Keeps only the visual the outline chose, so the deck keeps its planned variety. When the AI
 * skipped that visual, the one it did write stays; a slide left with nothing to show gets its
 * speech as points, never an empty slide.
 */
function applyOutline(slide: SlideItem, plan: OutlineSlide): SlideItem {
  const out: SlideItem = {
    ...slide,
    type: plan.type,
    sectionLabel: slide.sectionLabel || plan.sectionLabel,
  };
  const planned = VISUAL_KEYS.find((k) => k === plan.visual && out[k]);
  // Another visual the AI wrote only stands in when the slide would show nothing else.
  const keep =
    plan.type !== "content"
      ? null
      : (planned ?? (out.cards?.length ? null : VISUAL_KEYS.find((k) => out[k])));
  for (const k of VISUAL_KEYS) if (k !== keep) delete out[k];
  if (plan.type === "content" && !keep && !out.cards?.length) {
    const points = (out.speakerNotes || "")
      .split(/(?<=[.!?])\s+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 20)
      .slice(0, 4)
      .map((p) => (p.length > 140 ? `${p.slice(0, 137).replace(/\s+\S*$/, "")}…` : p));
    if (points.length) out.cards = [{ heading: "", points }];
  }
  return out;
}

/** A slide built from the outline alone, for the rare batch the AI could not write. */
function outlineOnlySlide(plan: OutlineSlide, index: number, total: number): SlideItem {
  return normalizeSlide(
    {
      type: plan.type,
      title: plan.title,
      sectionLabel: plan.sectionLabel,
      cards: plan.type === "title" ? undefined : [{ heading: plan.title, points: [plan.focus] }],
      subtitle: plan.type === "title" ? plan.focus : undefined,
    },
    index,
    total
  );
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

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "So'rov noto'g'ri yuborildi." }, { status: 400 });
    }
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
    // Topics are a line or two; the cap keeps a pasted essay from inflating every AI prompt.
    const cleanTopic = topic.trim().replace(/\s+/g, " ").slice(0, MAX_TOPIC_CHARS);
    const input: DeckPromptInput = {
      topic: cleanTopic,
      count,
      language: typeof language === "string" ? language : "uz",
      presentationType: typeof presentationType === "string" ? presentationType : "defense",
      sourceText: typeof sourceText === "string" ? sourceText : "",
    };
    const tally: Tally = {
      inputTokens: 0,
      outputTokens: 0,
      modelUsed: "docnova-presentation-engine",
    };

    let generatedSlides: SlideItem[] | null = null;
    try {
      // 2. Outline of the whole deck (small decks use the fixed structure).
      let outline = fallbackOutline(cleanTopic, count);
      if (count >= 4) {
        const raw = await requestJson<unknown>(
          buildOutlinePrompt(input),
          // ~100 tokens per planned slide; 8192 cut 100-slide plans short.
          Math.min(16384, 800 + count * 130),
          startTime,
          tally,
          hasSlides,
          "outline"
        );
        outline = normalizeOutline(raw, count, cleanTopic) ?? outline;
      }

      // 3. Full slides, written in parallel batches.
      const plan = batchPlan(count);
      const batches: OutlineSlide[][] = [];
      for (let i = 0; i < outline.length; i += plan.size)
        batches.push(outline.slice(i, i + plan.size));
      const results = await runLimited(
        batches.map(
          (batch, b) => () =>
            requestJson<unknown>(
              buildSlidesPrompt(input, outline, batch),
              Math.min(16384, 1200 + batch.length * 1300),
              startTime,
              tally,
              hasSlides,
              `batch ${b + 1}`
            )
        ),
        plan.parallel
      );

      const slides: (SlideItem | null)[] = new Array(count).fill(null);
      results.forEach((res, b) => {
        const raws = slidesOf(res) ?? [];
        batches[b].forEach((planned, k) => {
          // Prefer the slide the AI numbered n; fall back to its position in the batch.
          const byNumber = raws.find(
            (r) => r && typeof r === "object" && (r as { n?: unknown }).n === planned.n
          );
          const raw = byNumber ?? raws[k];
          if (!raw) return;
          const idx = planned.n - 1;
          slides[idx] = applyOutline(normalizeSlide(raw, idx, count), planned);
        });
      });
      const missing = slides.filter((s) => s === null).length;
      if (missing < count && missing / count <= MAX_MISSING_SHARE) {
        generatedSlides = slides.map((s, i) => s ?? outlineOnlySlide(outline[i], i, count));
      }
    } catch (err) {
      if (!(err instanceof FinalAiError)) throw err;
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
    let savedSlides: SlideItem[] | null = null;
    const imageQueries = generatedSlides.map((s) => cleanImageQuery(s.imageQuery));
    generatedSlides = generatedSlides.map((s, i) => ({
      ...s,
      imageQuery: imageQueries[i] || undefined,
    }));
    try {
      // Charts, tables, steps and infographics leave no room for a photo: none for those slides.
      const wanted = generatedSlides.map(slideUsesPhoto);
      // AI pictures (when switched on) and the stock photo search run side by side; a slide
      // shows its AI picture, else its stock photo.
      const [images, aiImages] = await Promise.all([
        findSlideImages(imageQueries, {
          fallbackQuery: imageQueries.find(Boolean) || cleanTopic,
          pexelsApiKey: process.env.PEXELS_API_KEY || undefined,
          wanted,
          fillGaps: generatedSlides.map((s) => s.type === "title" || s.type === "section"),
        }),
        generateSlideImages(
          generatedSlides.map((s, i) => ({ title: s.title, type: s.type, query: imageQueries[i] })),
          wanted,
          cleanTopic,
          Math.min(45_000, maxDuration * 1000 - (Date.now() - startTime) - 8_000)
        ),
      ]);
      // An AI picture is a whole file inside the slide; the saved copy keeps the stock photo's
      // address instead.
      savedSlides = generatedSlides.map((s, i) => (images[i] ? { ...s, image: images[i] } : s));
      generatedSlides = generatedSlides.map((s, i) => {
        const image = aiImages[i] ?? images[i];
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
      model: tally.modelUsed,
      status: "SUCCESS",
      inputTokens: tally.inputTokens,
      outputTokens: tally.outputTokens,
      requestDurationMs: duration,
    });

    const deckStyle = (
      ["academic", "modern", "minimalist"].includes(style) ? style : "academic"
    ) as PresentationStyle;
    await saveWork({
      userId,
      kind: "slides",
      workType: "Taqdimot",
      topic: cleanTopic,
      deck: { style: deckStyle, language: input.language, slides: savedSlides ?? generatedSlides },
    });

    return NextResponse.json({
      success: true,
      topic: cleanTopic,
      style: deckStyle,
      slidesCount: generatedSlides.length,
      language: input.language,
      slides: generatedSlides,
      generatedWith: tally.modelUsed,
      usage: {
        inputTokens: tally.inputTokens,
        outputTokens: tally.outputTokens,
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
