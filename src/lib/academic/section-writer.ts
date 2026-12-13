/**
 * Long academic works (kurs ishi, referat, BMI) cannot be written by a single
 * Gemini call: ~265 words per A4 page at ~3 tokens per Uzbek word means a
 * 30-page coursework is ~25k output tokens, i.e. 1.5–3 minutes of generation.
 * This module splits the work into its sections (Kirish, 1.1 … 3.3, Xulosa)
 * and writes them in parallel, each with its own word budget, so the whole
 * work arrives in roughly the time of the longest section.
 *
 * Any section that still fails after a retry makes the whole call throw: the
 * caller must then return an error and NOT charge the user, instead of filling
 * the gap with template text.
 */
import { generateGeminiContent, generateGeminiJson } from "@/lib/gemini";
import {
  calculateAcademicVolumeBudget,
  parseTargetPageCount,
  GOST_PAGE_METRICS,
  type AcademicModuleType,
  type SectionVolumeSpec,
} from "@/lib/academic-content-architect";
import type { CourseworkAiChapters, CourseworkAiTable } from "@/app/api/generate-coursework/route";

export const CHAPTER_KEYS = [
  "kirishContent",
  "sub1_1",
  "sub1_2",
  "sub1_3",
  "sub2_1",
  "sub2_2",
  "sub2_3",
  "sub3_1",
  "sub3_2",
  "sub3_3",
  "xulosaContent",
] as const;
export type ChapterKey = (typeof CHAPTER_KEYS)[number];

/** Measured on gemini-3.5-flash for Uzbek academic prose (≈3 tokens per word). */
const TOKENS_PER_WORD = 3.2;
/** Thinking models spend part of maxOutputTokens on reasoning. */
const THINKING_HEADROOM_TOKENS = 2048;
/** Measured: gemini-3.5-flash-lite wrote 4062 of ~5600 requested words (≈0.73). */
const LENGTH_OVERSHOOT = 1.35;
const MAX_PARALLEL_CALLS = 4;
const SECTION_TIMEOUT_MS = 110_000;
/** Gemini answers bursts with 503 "high demand"; waiting a few seconds usually clears it. */
const ERROR_BACKOFF_MS = [3_000, 8_000, 15_000];
/** Leaves headroom under the routes' 300s maxDuration for assembling and saving the work. */
const TOTAL_BUDGET_MS = 260_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface OutlineChapterLike {
  title: string;
  subsections: string[];
}

export interface WriteChaptersParams {
  topic: string;
  subject: string;
  language: "uz" | "uz-cyrl" | "ru";
  /** e.g. "kurs ishi", "referat", "bitiruv malakaviy ishi (BMI)" */
  workLabel: string;
  moduleType: AcademicModuleType;
  pageCount: string | number;
  outline: OutlineChapterLike[];
  /** Extra context: sample blueprint, notes read from an image, specialty… */
  context?: string;
  referencesCount?: number;
  /** Only these sections are written (BMI "part" option). Defaults to all. */
  only?: ChapterKey[];
  /** Returns a description of the problem when a section drifted off topic, else null. */
  checkTopic?: (key: ChapterKey, text: string) => string | null;
}

export interface WriteChaptersResult {
  chapters: CourseworkAiChapters;
  modelUsed: string;
  inputTokens: number;
  outputTokens: number;
  sectionBudgets: Record<ChapterKey, SectionVolumeSpec>;
}

function languageRule(language: WriteChaptersParams["language"]): string {
  if (language === "ru") return "Matnni FAQAT RUS TILIDA yozing.";
  if (language === "uz-cyrl") return "Matnni FAQAT O'ZBEK TILIDA, KIRILL yozuvida yozing.";
  return "Matnni FAQAT O'ZBEK TILIDA, LOTIN yozuvida yozing.";
}

function sectionHeading(key: ChapterKey, outline: OutlineChapterLike[]): string {
  if (key === "kirishContent") return "KIRISH";
  if (key === "xulosaContent") return "XULOSA VA TAKLIFLAR";
  const ch = Number(key[3]) - 1;
  const sub = Number(key[5]) - 1;
  const chapter = outline[ch];
  const subTitle = chapter?.subsections?.[sub] || `${ch + 1}.${sub + 1}-fasl`;
  return `${chapter?.title || `${ch + 1}-BOB`} → ${subTitle}`;
}

function sectionRole(key: ChapterKey): string {
  switch (key) {
    case "kirishContent":
      return "Kirish qismini to'liq ilmiy apparat bilan yozing. Har bir band qalin (**...**) yorliq bilan boshlansin: **Mavzuning dolzarbligi**, **Muammoning o'rganilganlik darajasi**, **Tadqiqotning maqsadi**, **Tadqiqotning vazifalari** (raqamlangan ro'yxat), **Tadqiqot obyekti**, **Tadqiqot predmeti**, **Tadqiqot usullari**, **Ilmiy yangiligi va amaliy ahamiyati**, **Ishning tuzilishi**.";
    case "xulosaContent":
      return "Butun ish bo'yicha 5–7 ta raqamlangan, sintez qilingan ilmiy xulosa va undan keyin aniq amaliy takliflar yozing. Boblardagi gaplarni so'zma-so'z takrorlamang.";
    default: {
      const ch = key[3];
      if (ch === "1")
        return "Bu I bobning fasli: faqat nazariy-konseptual tahlil — tushunchalar, olimlar qarashlari, modellar, xorijiy tajriba. Amaliy statistika yoki takliflar yozmang.";
      if (ch === "2")
        return "Bu II bobning fasli: O'zbekistondagi amaliy holat, tahlil va muammolar diagnostikasi. Raqamlar keltirilsa, rasmiy manbasini ko'rsating (stat.uz, vazirlik hisobotlari) yoki ularni muallif baholashi deb belgilang.";
      return "Bu III bobning fasli: aniq takliflar, mexanizmlar, bosqichma-bosqich «Yo'l xaritasi» va kutilayotgan samaradorlik.";
    }
  }
}

function outlineText(outline: OutlineChapterLike[]): string {
  return [
    "- Kirish",
    ...outline.map((ch) => `- ${ch.title}\n${ch.subsections.map((s) => `    • ${s}`).join("\n")}`),
    "- Xulosa va takliflar",
    "- Foydalanilgan adabiyotlar",
  ].join("\n");
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Headings are added by the page builder, so section bodies must not carry their own H1/H2. */
export function normalizeSectionBody(raw: string, heading: string): string {
  let text = raw
    .replace(/^```(?:markdown|md)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const lines = text.split("\n");
  // Drop a leading heading line that just repeats the section title.
  while (lines.length && /^\s*#{1,6}\s+/.test(lines[0])) lines.shift();
  text = lines.join("\n").trim();
  // Demote any remaining H1/H2 to H3 so they never break the document outline.
  text = text.replace(/^#{1,2}\s+/gm, "### ");
  void heading;
  return text;
}

async function runWithConcurrency<T>(tasks: Array<() => Promise<T>>, limit: number): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;
  async function worker() {
    while (next < tasks.length) {
      const idx = next++;
      results[idx] = await tasks[idx]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

/** Smallest section a short referat may have: below this a numbered section is not real text. */
export const REFERAT_MIN_SECTION_WORDS = 45;

/**
 * The 3×3 coursework layout never drops under ~10 pages of text, so a "5 bet" referat came out
 * at ~14 pages. Shrink every section so the text fits the pages asked for (the title page, the plan
 * and the references take about two and a half of them), keeping a floor so no section is a one-liner.
 */
export function fitReferatSections(
  sections: Record<ChapterKey, SectionVolumeSpec>,
  pageCount: string | number
): Record<ChapterKey, SectionVolumeSpec> {
  const pages = parseTargetPageCount(pageCount, "REFERAT");
  const wanted = Math.max(1.5, pages - 2.5) * GOST_PAGE_METRICS.WORDS_PER_PAGE_AVG;
  const total = CHAPTER_KEYS.reduce((sum, key) => sum + sections[key].targetWords, 0);
  if (total <= wanted) return sections;
  const factor = wanted / total;
  const fitted = {} as Record<ChapterKey, SectionVolumeSpec>;
  for (const key of CHAPTER_KEYS) {
    const spec = sections[key];
    const targetWords = Math.max(REFERAT_MIN_SECTION_WORDS, Math.round(spec.targetWords * factor));
    const minWords = Math.max(REFERAT_MIN_SECTION_WORDS, Math.round(spec.minWords * factor));
    const maxWords = Math.max(minWords + 25, Math.round(spec.maxWords * factor));
    fitted[key] = {
      ...spec,
      targetWords,
      minWords,
      maxWords,
      allocatedPages: Number((targetWords / GOST_PAGE_METRICS.WORDS_PER_PAGE_AVG).toFixed(1)),
      targetCharsWithSpaces: Math.round(spec.targetCharsWithSpaces * factor),
      minParagraphs: Math.max(
        1,
        Math.round(targetWords / GOST_PAGE_METRICS.WORDS_PER_PARAGRAPH_AVG)
      ),
    };
  }
  return fitted;
}

export async function writeAcademicChapters(
  params: WriteChaptersParams
): Promise<WriteChaptersResult> {
  const budget = calculateAcademicVolumeBudget(params.pageCount, params.moduleType);
  // Referat budgets use part1..3 keys; the page builder always uses the 3×3 chapter layout.
  const layoutBudget =
    params.moduleType === "REFERAT" || params.moduleType === "INDEPENDENT_WORK"
      ? calculateAcademicVolumeBudget(params.pageCount, "COURSEWORK")
      : budget;
  let sectionBudgets = {} as Record<ChapterKey, SectionVolumeSpec>;
  for (const key of CHAPTER_KEYS) sectionBudgets[key] = layoutBudget.sections[key];
  // The overshoot makes long sections reach their length; a short referat that was shrunk to
  // fit its pages must not be asked for a third more again.
  let lengthOvershoot = LENGTH_OVERSHOOT;
  if (params.moduleType === "REFERAT" || params.moduleType === "INDEPENDENT_WORK") {
    const fitted = fitReferatSections(sectionBudgets, params.pageCount);
    if (fitted !== sectionBudgets) lengthOvershoot = 1;
    sectionBudgets = fitted;
  }

  const keys = params.only?.length ? params.only : [...CHAPTER_KEYS];
  const plan = outlineText(params.outline);
  const langRule = languageRule(params.language);
  const systemInstruction = `Siz O'zbekiston Respublikasi oliy ta'lim standartlari (OTFIV) bo'yicha yetakchi professorsiz. Faqat «${params.topic}» mavzusi doirasida, ilmiy uslubda, takrorlarsiz yozasiz. ${langRule}`;

  let inputTokens = 0;
  let outputTokens = 0;
  const modelsUsed = new Set<string>();
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  // Once one section has failed the work cannot be delivered, so stop spending tokens on the rest.
  let aborted = false;

  const writeSection = async (key: ChapterKey): Promise<[ChapterKey, string]> => {
    const spec = sectionBudgets[key];
    const heading = sectionHeading(key, params.outline);
    // Models consistently deliver ~75% of the words asked for, so ask for proportionally more.
    const askMinWords = Math.round(spec.minWords * lengthOvershoot);
    const askMaxWords = Math.round(spec.maxWords * lengthOvershoot);
    const basePrompt = `${params.workLabel.toUpperCase()}: «${params.topic}»
Fan: «${params.subject}»
${params.context ? `\nQO'SHIMCHA MA'LUMOT / TALABLAR:\n"""\n${params.context.slice(0, 6000)}\n"""\n` : ""}
ISHNING TO'LIQ REJASI (kontekst uchun):
${plan}

SIZ HOZIR FAQAT SHU QISMNI YOZASIZ: «${heading}»
${sectionRole(key)}

HAJM: ${askMinWords}–${askMaxWords} so'z (taxminan ${spec.allocatedPages} bet A4), kamida ${spec.minParagraphs} ta to'liq abzas. Hajmni albatta bajaring${lengthOvershoot === 1 ? `, lekin ${askMaxWords} so'zdan oshirmang: ish qisqa bo'lishi kerak` : ""}.

QOIDALAR:
- ${langRule}
- Bo'lim sarlavhasini yozmang — u avtomatik qo'yiladi. Ichki kichik sarlavha kerak bo'lsa, faqat ### ishlating.
- Reja bo'yicha boshqa bo'limlarning mazmunini yozmang va takrorlamang.
- Manbasiz, to'qima statistik raqamlar keltirmang.
- Gapni yarim so'zda uzmang. Faqat bo'lim matnini qaytaring.`;

    const maxOutputTokens = Math.min(
      16384,
      Math.ceil(askMaxWords * TOKENS_PER_WORD) + THINKING_HEADROOM_TOKENS
    );
    const minAcceptable = Math.round(spec.minWords * 0.6);
    const goodEnough = Math.round(spec.minWords * 0.85);

    let best = "";
    let bestOnTopic = false;
    let hint = "";
    let qualityRetries = 0;
    let errorRetries = 0;
    for (;;) {
      if (aborted) throw new Error("Aborted: another section failed");
      const remainingMs = deadline - Date.now();
      if (remainingMs < 15_000) {
        if (countWords(best) >= minAcceptable) break;
        throw new Error(`Section ${key}: out of time`);
      }
      const prompt = hint ? `${basePrompt}\n\nDIQQAT: ${hint}` : basePrompt;
      try {
        const res = await generateGeminiContent(prompt, {
          systemInstruction,
          temperature: hint ? 0.15 : 0.35,
          maxOutputTokens,
          timeoutMs: Math.min(SECTION_TIMEOUT_MS, remainingMs - 5_000),
        });
        inputTokens += res.usage.promptTokenCount;
        outputTokens += res.usage.candidatesTokenCount;
        modelsUsed.add(res.modelUsed);
        const body = normalizeSectionBody(res.text, heading);
        const issue = params.checkTopic?.(key, body) ?? null;
        const onTopic = !issue;
        if (
          (onTopic && !bestOnTopic) ||
          (onTopic === bestOnTopic && countWords(body) > countWords(best))
        ) {
          best = body;
          bestOnTopic = onTopic;
        }
        if (bestOnTopic && countWords(best) >= goodEnough) break;
        if (qualityRetries++ >= 1) break;
        hint = issue
          ? `oldingi javob mavzudan chetga chiqdi (${issue}). FAQAT «${params.topic}» mavzusi va «${params.subject}» fani doirasida yozing.`
          : `oldingi javob juda qisqa bo'ldi (${countWords(best)} so'z). Kamida ${askMinWords} so'z yozing.`;
      } catch (err) {
        if (errorRetries >= ERROR_BACKOFF_MS.length) {
          if (countWords(best) >= minAcceptable) break;
          throw err;
        }
        await sleep(ERROR_BACKOFF_MS[errorRetries++]);
      }
    }

    if (countWords(best) < minAcceptable) {
      throw new Error(`Section ${key} too short: ${countWords(best)} of ${spec.minWords} words`);
    }
    return [key, best];
  };

  const writeExtras = async (): Promise<
    Pick<CourseworkAiChapters, "sub2_table" | "references">
  > => {
    const refsCount = params.referencesCount ?? budget.requiredReferencesCount;
    const prompt = `${params.workLabel.toUpperCase()}: «${params.topic}» (fan: «${params.subject}»)
ISHNING REJASI:
${plan}

Quyidagilarni tayyorlang:
1. sub2_table: II bob uchun «${params.topic}» bo'yicha 5 ustunli, kamida 4 qatorli qiyosiy tahliliy jadval va manba izohi (sourceNote).
2. references: mavzuga bevosita aloqador ${refsCount} ta real manba, GOST bo'yicha (O'zR qonunlari va Prezident farmonlari lex.uz, darsliklar, ilmiy maqolalar). Raqamsiz yozing. To'qima kitob nomlarini yozmang.
${langRule}

Faqat JSON qaytaring:
{"sub2_table":{"title":"...","headers":["№","...","...","...","..."],"rows":[["1","...","...","...","..."]],"sourceNote":"Manba: ..."},"references":["...","..."]}`;
    type Extras = { sub2_table?: CourseworkAiTable; references?: string[] };
    let res: Awaited<ReturnType<typeof generateGeminiJson<Extras>>> | null = null;
    for (let attempt = 0; !res && attempt <= ERROR_BACKOFF_MS.length; attempt++) {
      if (aborted || deadline - Date.now() < 15_000) break;
      try {
        res = await generateGeminiJson<Extras>(prompt, {
          systemInstruction,
          temperature: 0.2,
          maxOutputTokens: 6144,
          timeoutMs: Math.min(SECTION_TIMEOUT_MS, deadline - Date.now() - 5_000),
        });
      } catch {
        if (attempt < ERROR_BACKOFF_MS.length) await sleep(ERROR_BACKOFF_MS[attempt]);
      }
    }
    // The table and reference list are optional: the page builder has curated fallbacks for them.
    if (!res) return {};
    inputTokens += res.usage.promptTokenCount;
    outputTokens += res.usage.candidatesTokenCount;
    modelsUsed.add(res.modelUsed);
    const table = res.data?.sub2_table;
    const validTable =
      table && Array.isArray(table.headers) && Array.isArray(table.rows) && table.rows.length > 0
        ? table
        : undefined;
    const refs = Array.isArray(res.data?.references)
      ? res.data.references.filter((r) => typeof r === "string" && r.trim().length > 10)
      : undefined;
    return { sub2_table: validTable, references: refs };
  };

  const needsExtras = keys.some((k) => k.startsWith("sub2_") || k === "xulosaContent");
  const tasks: Array<() => Promise<unknown>> = keys.map(
    (k) => () =>
      writeSection(k).catch((err) => {
        aborted = true;
        throw err;
      })
  );
  if (needsExtras) tasks.push(() => writeExtras());

  const results = await runWithConcurrency(tasks, MAX_PARALLEL_CALLS);

  const chapters: CourseworkAiChapters = {};
  for (const r of results) {
    if (Array.isArray(r)) {
      const [key, text] = r as [ChapterKey, string];
      chapters[key] = text;
    } else if (r && typeof r === "object") {
      Object.assign(chapters, r);
    }
  }

  return {
    chapters,
    modelUsed: [...modelsUsed].join(",") || "gemini",
    inputTokens,
    outputTokens,
    sectionBudgets,
  };
}

/** User-facing error for when the AI could not finish the work. No credit is charged. */
export const AI_UNAVAILABLE_MESSAGE =
  "AI xizmati hozir juda band, ish to'liq yozilmadi. Limitingiz yechilmadi — bir necha daqiqadan so'ng qayta urinib ko'ring.";
