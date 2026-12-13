import {
  type AmaliyIshDocument,
  type AmaliyIshFormInput,
  type AmaliyIshSolutionStep,
  type AmaliyIshTable,
  type AmaliyIshTopicProblem,
  renderAmaliyIshToMarkdown,
} from "@/lib/amaliy-ish-generator";
import { fixArithmeticLine, propagateFixes, type ArithmeticFix } from "@/lib/amaliy-ish-arithmetic";

/**
 * True only for real dispersion-analysis (ANOVA) topics. Those get the calculated
 * 18-variant style document; every other topic is written by the AI in full.
 * Words such as "statistika", "ekonometrika", "smena" or "Fisher" are not enough:
 * correlation, regression or elasticity topics must not turn into ANOVA.
 */
export function isAnovaTopic(text: string): boolean {
  return /\banova\b|dispersi(?:on|ya|yaviy)\s+tahlil|дисперсионн[а-яё]*\s+анализ|analysis\s+of\s+variance/i.test(
    text
  );
}

/** The default form situation belongs to the ANOVA sample; it says nothing about other topics. */
const ANOVA_SAMPLE_SITUATION = /ishlab chiqarish smenalari va xodimlar so'rovi/i;

/** Points per problem, the same scale as the calculated sample (4 problems = 10 points). */
const PROBLEM_POINTS = [3.5, 2, 3, 1.5];

export interface AiTopicWorkResponse {
  situation?: string;
  introduction?: {
    relevance?: string;
    purpose?: string;
    tasks?: string[];
    objectAndSubject?: string;
    methods?: string[];
  };
  theory?: {
    paragraphs?: string[];
    keyFormulas?: Array<{ name?: string; formula?: string; note?: string }>;
  };
  problems?: Array<{
    title?: string;
    condition?: string;
    initialTable?: unknown;
    steps?: Array<{
      heading?: string;
      text?: string;
      items?: string[];
      formulas?: string[];
      table?: unknown;
    }>;
    answer?: string;
    interpretation?: string;
    recommendations?: string[];
  }>;
  conclusions?: string[];
  practicalRecommendations?: string[];
  references?: string[];
}

function str(value: unknown, max = 4000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function strList(value: unknown, maxItems = 12, maxLen = 1500): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => (typeof v === "number" ? String(v) : str(v, maxLen)))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizeTable(value: unknown, fallbackTitle: string): AmaliyIshTable | undefined {
  if (!value || typeof value !== "object") return undefined;
  const t = value as { title?: unknown; headers?: unknown; rows?: unknown; footerNote?: unknown };
  const headers = strList(t.headers, 10, 120);
  if (headers.length < 2 || !Array.isArray(t.rows)) return undefined;
  const rows = t.rows
    .filter((r): r is unknown[] => Array.isArray(r))
    .slice(0, 30)
    .map((r) =>
      headers.map((_, i) => {
        const cell = r[i];
        if (typeof cell === "number" && Number.isFinite(cell)) return cell;
        return typeof cell === "string" ? cell.trim().slice(0, 300) : "—";
      })
    );
  if (rows.length === 0) return undefined;
  const footerNote = str(t.footerNote, 400);
  return {
    title: str(t.title, 200) || fallbackTitle,
    headers,
    rows,
    ...(footerNote ? { footerNote } : {}),
  };
}

function formatPoints(n: number, language: "uz" | "ru" | "en"): string {
  const num = String(n).replace(".", ",");
  return language === "ru" ? `${num} БАЛЛ` : language === "en" ? `${n} POINTS` : `${num} BALL`;
}

function problemTitle(n: number, language: "uz" | "ru" | "en"): string {
  return language === "ru" ? `ЗАДАЧА ${n}` : language === "en" ? `PROBLEM ${n}` : `${n}-MASALA`;
}

/** Lines that would show the AI drifted back to the ANOVA sample. */
function countAnovaMentions(text: string): number {
  return (
    text.match(/\banova\b|dispersion\s+tahlil|дисперсионн[а-яё]*\s+анализ|fisher\s+lsd/gi) || []
  ).length;
}

/**
 * Re-computes every numeric chain in a problem's solution and fixes a wrong result there and
 * wherever the problem repeated it. Returns the fixes so the conclusions can be fixed too.
 */
export function fixProblemArithmetic(problem: AmaliyIshTopicProblem): ArithmeticFix[] {
  const fixes: ArithmeticFix[] = [];
  const checkLines = (lines?: string[]) =>
    lines?.map((line) => {
      const res = fixArithmeticLine(propagateFixes(line, fixes));
      fixes.push(...res.fixes);
      return res.line;
    });
  const carry = (text?: string) => (text && fixes.length ? propagateFixes(text, fixes) : text);
  const carryTable = (table?: AmaliyIshTable) =>
    table && fixes.length
      ? {
          ...table,
          rows: table.rows.map((row) =>
            row.map((cell) => (typeof cell === "string" ? propagateFixes(cell, fixes) : cell))
          ),
        }
      : table;

  for (const step of problem.steps) {
    if (step.text) step.text = carry(step.text);
    if (step.formulas) step.formulas = checkLines(step.formulas);
    if (step.items) step.items = checkLines(step.items);
    if (step.table) step.table = carryTable(step.table);
  }
  if (fixes.length) {
    problem.answer = carry(problem.answer);
    problem.interpretation = carry(problem.interpretation) ?? problem.interpretation;
    problem.recommendations = problem.recommendations.map((r) => carry(r) ?? r);
  }
  return fixes;
}

export function buildAmaliyIshTopicPrompt(input: AmaliyIshFormInput): string {
  const language = input.language || "uz";
  const langName =
    language === "ru"
      ? "rus tilida (на русском языке)"
      : language === "en"
        ? "ingliz tilida (in English)"
        : "o'zbek tilida (lotin yozuvida)";
  const n = input.problemCount;
  const situationLine = ANOVA_SAMPLE_SITUATION.test(input.situation || "")
    ? "- Vaziyat / keys: berilmagan — mavzuga mos real vaziyatni o'zingiz tanlang"
    : `- Vaziyat / keys: "${input.situation}"`;

  return `Siz O'zbekiston Respublikasi Oliy ta'lim, fan va innovatsiyalar vazirligi talablari bo'yicha "${input.subject}" fani yetakchi professori hamda akademik muharririsiz.

Vazifangiz: talaba uchun "${input.topic}" mavzusida TO'LIQ amaliy ishni ${langName} yozing: kirish, nazariy asoslar, ${n} ta amaliy masala va ularning bosqichma-bosqich to'liq yechimi (hisob-kitoblar, kerak bo'lsa jadvallar bilan), xulosalar va adabiyotlar.

AMALIY ISH PARAMETRLARI:
- OTM: "${input.university}"
- Kafedra: "${input.department || ""}"
- Fan: "${input.subject}"
- Mavzu: "${input.topic}"
${situationLine}
- Variant: "${input.variant}"
- Masalalar soni: ${n}
${input.customProblemText ? `- Talaba kiritgan / rasmdan yuklangan masala va talablar (HAMMASINI SAQLA VA YECH):\n"""\n${input.customProblemText}\n"""` : ""}

QAT'IY TALABLAR:
1. Butun ish FAQAT "${input.topic}" mavzusi va "${input.subject}" fani haqida bo'lsin (dispersion tahlil yoki begona fan atamalarini aralashtirmang!). Mavzu ANOVA haqida bo'lmasa, ANOVA, dispersion tahlil, Fisher F-mezoni va LSD haqida umuman yozmang.
2. Har bir masala mavzuga xos, aniq sonli ma'lumotlarga ega real topshiriq bo'lsin (variant raqamiga mos sonlar). Yechim 3-6 bosqichdan iborat bo'lsin: har bosqichda formula, sonlarni qo'yib hisoblash va oraliq natija. Hisob-kitoblar matematik jihatdan TO'G'RI bo'lsin, oraliq va yakuniy natijalar bir-biriga mos kelsin. Har bir formulani "belgi = umumiy formula = sonlar qo'yilgan ifoda = natija" ko'rinishida yozing (masalan: r = Σxy / √(Σx² × Σy²) = 1234 / √(1300 × 1180) = 0,996): sonli ifodani yozishdan oldin uni ichingizda qayta tekshiring.
3. Kerakli joyda jadval bering (dastlabki ma'lumotlar, hisoblash jadvali, natijalar jadvali). Jadval qatorlaridagi katakchalar soni sarlavhalar soniga teng bo'lsin.
4. Nazariy qism: mavzuning mohiyati, asosiy tushunchalari, formulalari va tahlil algoritmi (4-5 ta to'liq abzas) hamda 3-6 ta asosiy formula.
5. Adabiyotlar: "${input.subject}" fani bo'yicha O'zbekiston OTMlarida qo'llaniladigan darsliklar, xorijiy darsliklar va me'yoriy hujjatlardan 6-8 ta real manba. Uydirma manba keltirmang.
6. Matnlarda markdown belgilarisiz oddiy matn yozing. Formulalarni oddiy matnda yozing (masalan: E = (ΔQ/Q) / (ΔP/P)).

Faqat quyidagi toza JSON formatida javob bering (hech qanday qo'shimcha matnsiz):
{
  "situation": "Amaliy vaziyat (keys) qisqacha, 1 jumla",
  "introduction": {
    "relevance": "Mavzuning dolzarbligi (4-5 jumla)",
    "purpose": "Amaliy ishning maqsadi",
    "tasks": ["1-vazifa", "2-vazifa", "3-vazifa", "4-vazifa", "5-vazifa"],
    "objectAndSubject": "Tadqiqot obyekti: ...; Tadqiqot predmeti: ...",
    "methods": ["1-metod", "2-metod", "3-metod"]
  },
  "theory": {
    "paragraphs": ["1-abzas", "2-abzas", "3-abzas", "4-abzas"],
    "keyFormulas": [{ "name": "Ko'rsatkich nomi", "formula": "Formula", "note": "Izoh" }]
  },
  "problems": [
    {
      "condition": "1-masala sharti (aniq sonlar bilan)",
      "initialTable": { "title": "1-jadval. Dastlabki ma'lumotlar", "headers": ["Ustun 1", "Ustun 2"], "rows": [["...", "..."]] },
      "steps": [
        {
          "heading": "1-bosqich. ...",
          "text": "Bosqich izohi",
          "formulas": ["formula = qiymatlar = natija"],
          "items": ["oraliq natija"],
          "table": { "title": "Hisoblash jadvali", "headers": ["..."], "rows": [["..."]] }
        }
      ],
      "answer": "Yakuniy javob (sonlar bilan)",
      "interpretation": "Natijaning iqtisodiy / ilmiy talqini",
      "recommendations": ["1-tavsiya", "2-tavsiya"]
    }
  ],
  "conclusions": ["1-xulosa", "2-xulosa", "3-xulosa", "4-xulosa"],
  "practicalRecommendations": ["1-tavsiya", "2-tavsiya", "3-tavsiya"],
  "references": ["1. Muallif. Kitob nomi. — Shahar: Nashriyot, yil."]
}

"problems" massivida AYNAN ${n} ta masala bo'lsin. "initialTable" va "table" maydonlari ixtiyoriy: kerak bo'lmasa ularni qo'ymang.`;
}

/**
 * Turns the AI reply into a full practical-work document for a non-ANOVA topic.
 * Returns null when the reply is incomplete or drifted to ANOVA: the caller then
 * reports a failure and does not charge the user.
 */
export function buildAiTopicAmaliyIsh(
  input: AmaliyIshFormInput,
  data: AiTopicWorkResponse | null | undefined
): AmaliyIshDocument | null {
  if (!data || typeof data !== "object") return null;
  const language = input.language || "uz";
  const n = input.problemCount;

  const intro = data.introduction ?? {};
  const relevance = str(intro.relevance);
  const purpose = str(intro.purpose);
  const theoryParagraphs = strList(data.theory?.paragraphs, 8, 4000);
  const conclusions = strList(data.conclusions, 10);
  const references = strList(data.references, 12, 500);
  if (!relevance || !purpose || theoryParagraphs.length < 2) return null;
  if (conclusions.length < 2 || references.length < 3) return null;

  const problems: AmaliyIshTopicProblem[] = [];
  for (const raw of Array.isArray(data.problems) ? data.problems : []) {
    if (problems.length >= n) break;
    const condition = str(raw?.condition);
    const steps: AmaliyIshSolutionStep[] = (Array.isArray(raw?.steps) ? raw.steps : [])
      .slice(0, 10)
      .map((s, i) => {
        const table = sanitizeTable(s?.table, `${problems.length + 1}.${i + 1}-jadval`);
        const items = strList(s?.items);
        const formulas = strList(s?.formulas, 12, 600);
        const text = str(s?.text);
        return {
          heading: str(s?.heading, 200) || `${i + 1}-bosqich`,
          ...(text ? { text } : {}),
          ...(items.length ? { items } : {}),
          ...(formulas.length ? { formulas } : {}),
          ...(table ? { table } : {}),
        };
      })
      .filter((s) => s.text || s.items || s.formulas || s.table);
    const interpretation = str(raw?.interpretation);
    if (condition.length < 20 || steps.length === 0 || !interpretation) continue;

    const number = problems.length + 1;
    const answer = str(raw?.answer, 1500);
    const initialTable = sanitizeTable(
      raw?.initialTable,
      `${number}-jadval. Dastlabki ma'lumotlar`
    );
    problems.push({
      number,
      title: problemTitle(number, language),
      points: formatPoints(PROBLEM_POINTS[number - 1] ?? 2, language),
      condition,
      ...(initialTable ? { initialTable } : {}),
      steps,
      ...(answer ? { answer } : {}),
      interpretation,
      recommendations: strList(raw?.recommendations, 5),
    });
  }
  if (problems.length < n) return null;

  // The AI sometimes slips on arithmetic (r = 0,86 where 0,996 is right): check every chain.
  const arithmeticFixes = problems.flatMap((problem) => fixProblemArithmetic(problem));
  if (arithmeticFixes.length) {
    console.warn("[AMALIY_ISH_ARITHMETIC_FIXED]", arithmeticFixes);
  }

  const keyFormulas = (Array.isArray(data.theory?.keyFormulas) ? data.theory.keyFormulas : [])
    .map((f) => ({
      name: str(f?.name, 200),
      formula: str(f?.formula, 400),
      note: str(f?.note, 600),
    }))
    .filter((f) => f.name && f.formula)
    .slice(0, 10);

  const subject = input.subject;
  const topic = input.topic;
  const variantNumber = input.variant.match(/\d+/)?.[0] ?? "1";
  const aiSituation = str(data.situation, 300);
  const situation =
    !input.situation || ANOVA_SAMPLE_SITUATION.test(input.situation)
      ? aiSituation || topic
      : input.situation;

  const meta: AmaliyIshDocument["meta"] = {
    ministry:
      language === "ru"
        ? "МИНИСТЕРСТВО ВЫСШЕГО ОБРАЗОВАНИЯ, НАУКИ И ИННОВАЦИЙ РЕСПУБЛИКИ УЗБЕКИСТАН"
        : language === "en"
          ? "MINISTRY OF HIGHER EDUCATION, SCIENCE AND INNOVATIONS OF THE REPUBLIC OF UZBEKISTAN"
          : "O'ZBEKISTON RESPUBLIKASI OLIY TA'LIM, FAN VA INNOVATSIYALAR VAZIRLIGI",
    university: input.university,
    department: input.department || "",
    subject,
    workType:
      language === "ru"
        ? "ПРАКТИЧЕСКАЯ РАБОТА (AMALIY ISH)"
        : language === "en"
          ? "PRACTICAL WORK (AMALIY ISH)"
          : "AMALIY ISH",
    variant:
      language === "ru"
        ? `ВАРИАНТ ${variantNumber}`
        : language === "en"
          ? `VARIANT ${variantNumber}`
          : `${variantNumber}-VARIANT`,
    topic,
    situation,
    // Blank lines, never a made-up person: a student who leaves these empty fills them in by hand.
    studentName: input.studentName || "____________________ (F.I.Sh.)",
    studentGroup: input.studentGroup || "__________",
    teacherName: input.teacherName || "____________________ (F.I.Sh.)",
    city: input.city || "Toshkent",
    year: input.year || String(new Date().getFullYear()),
    language,
    totalPoints:
      Math.round(PROBLEM_POINTS.slice(0, problems.length).reduce((a, b) => a + b, 0) * 100) / 100,
  };

  const tasks = strList(intro.tasks, 8);
  const methods = strList(intro.methods, 8);
  const objectAndSubject = str(intro.objectAndSubject);

  const doc: Omit<AmaliyIshDocument, "markdown"> = {
    kind: "ai-topic",
    meta,
    methodologicalNote: { title: "", rules: [] },
    introduction: {
      title: language === "ru" ? "ВВЕДЕНИЕ" : language === "en" ? "INTRODUCTION" : "KIRISH",
      relevance,
      purpose,
      tasks: tasks.length ? tasks : [purpose],
      objectAndSubject: objectAndSubject || topic,
      methods: methods.length ? methods : [subject],
    },
    theorySection: {
      title:
        language === "ru"
          ? `ГЛАВА I. ТЕОРЕТИЧЕСКИЕ ОСНОВЫ ТЕМЫ «${topic}»`
          : language === "en"
            ? `CHAPTER I. THEORETICAL FOUNDATIONS OF «${topic}»`
            : `I BOB. «${topic}» MAVZUSINING NAZARIY ASOSLARI`,
      paragraphs: theoryParagraphs,
      keyFormulas,
    },
    problems: [],
    topicProblems: problems,
    excelSection: { title: "", subtitle: "", steps: [], tableTitle: "", formulas: [] },
    summarySection: {
      title:
        language === "ru"
          ? "ОБЩИЕ ВЫВОДЫ И ПРАКТИЧЕСКИЕ РЕКОМЕНДАЦИИ"
          : language === "en"
            ? "GENERAL CONCLUSIONS AND PRACTICAL RECOMMENDATIONS"
            : "UMUMIY XULOSA VA AMALIY TAVSIYALAR",
      comparisonTable: { title: "", headers: [], rows: [] },
      conclusions: arithmeticFixes.length
        ? conclusions.map((c) => propagateFixes(c, arithmeticFixes))
        : conclusions,
      practicalRecommendations: strList(data.practicalRecommendations, 8),
    },
    references,
  };

  const markdown = renderAmaliyIshToMarkdown(doc);
  // The topic is not ANOVA, so a reply full of ANOVA means the AI ignored the topic.
  if (!isAnovaTopic(`${topic} ${subject}`) && countAnovaMentions(markdown) > 2) return null;

  return { ...doc, markdown };
}
