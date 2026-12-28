// Long works are written section by section in parallel; see lib/academic/section-writer.
export const maxDuration = 300;
import { aiFairShareGate } from "@/lib/ai/fair-share";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { saveWork } from "@/lib/saved-works";
import { authOptions } from "@/lib/auth-options";
import { generateGeminiContent } from "@/lib/gemini";
import {
  checkUserLimit,
  trackAIUsage,
  deductUserAiCredit,
  refundUserAiCredit,
  getUserSubscription,
} from "@/lib/limits";
import {
  generateTopicOutline,
  generateAcademicPages,
  CourseworkData,
  type CourseworkAiChapters,
  type CourseworkAiTable,
} from "@/app/api/generate-coursework/route";
import {
  writeAcademicChapters,
  AI_UNAVAILABLE_MESSAGE,
  type ChapterKey,
} from "@/lib/academic/section-writer";

import { analyzeSampleDocument } from "@/lib/academic-sample-intelligence";
import {
  evaluateGeneratedWorkFidelity,
  IMAGE_TOPICS_CONTEXT_MARKER,
} from "@/lib/academic/topic-fidelity";
import { extractBase64Image } from "@/lib/academic/topic-parser";
import { joinReferatPages } from "@/lib/academic/referat-layout";

/** 40–80 pages is what one request can write in time (see section-writer). */
const BMI_MIN_PAGES = 40;
const BMI_MAX_PAGES = 80;
const REFERAT_MAX_PAGES = 30;

function bmiSectionsForPart(part: string): ChapterKey[] | undefined {
  const p = part.toLowerCase();
  if (p.includes("to'liq bmi") || p.includes("barcha boblar")) return undefined;
  if (p.includes("kirish")) return ["kirishContent"];
  if (p.startsWith("iii bob")) return ["sub3_1", "sub3_2", "sub3_3"];
  if (p.startsWith("ii bob")) return ["sub2_1", "sub2_2", "sub2_3"];
  if (p.startsWith("i bob")) return ["sub1_1", "sub1_2", "sub1_3"];
  if (p.includes("xulosa")) return ["xulosaContent"];
  return undefined;
}

function renderBmiTable(table: CourseworkAiTable): string {
  if (!table?.headers?.length || !table.rows?.length) return "";
  const head = `| ${table.headers.join(" | ")} |\n| ${table.headers.map(() => "---").join(" | ")} |`;
  const rows = table.rows.map((r) => `| ${r.join(" | ")} |`).join("\n");
  return `### ${table.title}\n\n${head}\n${rows}${table.sourceNote ? `\n\n*${table.sourceNote}*` : ""}`;
}

export async function POST(req: Request) {
  const startTime = Date.now();
  let userId: string | undefined;
  let plan = "FREE";
  let creditDeducted = false;
  let trackedUsageId: string | null = null;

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
          message:
            "Akademik generatorlardan foydalanish uchun profilingizga kiring yoki ro'yxatdan o'ting.",
        },
        { status: 401 }
      );
    }

    const sub = await getUserSubscription(userId);
    plan = sub.plan;

    const limitCheck = await checkUserLimit(userId, "coursework");
    if (!limitCheck.allowed) {
      await trackAIUsage({
        userId,
        plan,
        feature: "ACADEMIC_GENERATION",
        status: "QUOTA_EXCEEDED",
        errorCode: "LIMIT_EXCEEDED",
      });
      return NextResponse.json(
        {
          error: "Limit reached",
          requireUpgrade: true,
          upgradeMessage:
            limitCheck.error ||
            "Akademik hujjat yaratish bo'yicha limitingiz tugadi. Pro yoki Premium tarifga o'ting.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { action, part, length, language = "uz", templateText = "" } = body;
    const rawTemplateStr =
      typeof templateText === "string" ? templateText.trim().slice(0, 12000) : "";
    const isStructuredSampleBlueprint = rawTemplateStr.startsWith(
      "[NAMUNA HUJJATNING TUZILMA VA FORMAT QOLIPI"
    );
    const isImageTopicsContext = rawTemplateStr.startsWith(IMAGE_TOPICS_CONTEXT_MARKER);
    const sanitizedTemplate = rawTemplateStr
      ? isStructuredSampleBlueprint || isImageTopicsContext
        ? rawTemplateStr.slice(0, isImageTopicsContext ? 8000 : 4000)
        : analyzeSampleDocument({
            rawText: rawTemplateStr,
            fileName: "namuna.docx",
            fileSize: rawTemplateStr.length,
          }).structuralBlueprint
      : "";
    const rawImage = String(body.image || body.imageBase64 || "").trim();
    const hasImage = Boolean(rawImage);
    const mimeType = String(body.mimeType || "image/jpeg").trim();

    const topic = String(body.topic || "")
      .trim()
      .slice(0, 300);
    const subject = String(body.subject || "")
      .trim()
      .slice(0, 200);
    const specialty = String(body.specialty || "")
      .trim()
      .slice(0, 200);
    const university = String(body.university || "")
      .trim()
      .slice(0, 200);
    const faculty = String(body.faculty || "")
      .trim()
      .slice(0, 200);
    const studentName = String(body.studentName || "")
      .trim()
      .slice(0, 150);
    const teacherName = String(body.teacherName || "")
      .trim()
      .slice(0, 150);
    const workType = String(body.workType || "")
      .trim()
      .slice(0, 150);
    const prepType = String(body.prepType || "")
      .trim()
      .slice(0, 150);

    const saveResult = (markdown: string, fallbackType: string) =>
      saveWork({
        userId,
        workType: (action === "generate-exam-prep" ? prepType : workType) || fallbackType,
        kind:
          action === "generate-exam-prep"
            ? "exam"
            : action === "generate-bmi"
              ? "diploma"
              : undefined,
        topic,
        subject: subject || specialty,
        university,
        faculty,
        studentName,
        teacherName,
        language: String(language).slice(0, 10),
        markdown,
      });

    // Validation: topic is optional when an image is provided.
    // If neither topic nor image is provided, return 400 error.
    if (!topic && !hasImage) {
      return NextResponse.json(
        { error: "Mavzu kiritilishi yoki rasm yuklanishi shart" },
        { status: 400 }
      );
    }

    let extractedImage: { data: string; mimeType: string } | null = null;
    if (hasImage) {
      const imgRes = extractBase64Image(rawImage, mimeType);
      if (!imgRes.ok) {
        return NextResponse.json({ error: imgRes.error }, { status: imgRes.status });
      }
      extractedImage = { data: imgRes.data, mimeType: imgRes.mimeType };
    }

    const currentYear = new Date().getFullYear();
    const isRu = language === "ru";
    const selectedPart = part || "To'liq BMI majmuasi (Barcha boblar va 30 ta adabiyot)";
    const effectivePages = String(body.pageCount || length || "10")
      .trim()
      .slice(0, 30);
    const cleanEffectivePages = effectivePages.replace(/\s*bet.*$/i, "").trim() || effectivePages;
    const bmiPages = String(body.pageCount || "70")
      .trim()
      .slice(0, 10);

    const isGenericTopicPlaceholder =
      !topic ||
      topic.toLowerCase() === "referat" ||
      topic.toLowerCase() === "mustaqil ish" ||
      topic.toLowerCase() === "diplom ishi" ||
      topic.toLowerCase() === "bmi" ||
      topic.toLowerCase().startsWith("rasmdagi") ||
      Boolean(body.imageMode);

    // Multimodal flow: Image is provided without a text topic (or with generic image placeholder).
    // Instruct Gemini SDK to:
    // 1. Extract all topics/items listed in the uploaded image.
    // 2. Generate structured academic content for EACH extracted topic, strictly adhering to the selected pageCount.
    if (hasImage && isGenericTopicPlaceholder && extractedImage) {
      const academicLabel =
        action === "generate-bmi"
          ? isRu
            ? "Выпускная квалификационная работа (ВКР / BMI)"
            : "Bitiruv Malakaviy Ishi (BMI)"
          : action === "generate-exam-prep"
            ? isRu
              ? "Экзаменационные билеты и конспект"
              : "Imtihon savollari va bilet konspekti"
            : isRu
              ? "Реферат / Самостоятельная работа"
              : "Referat va Mustaqil ish";

      const imagePrompt = isRu
        ? `Вы — ведущий профессор и академический эксперт высшей квалификации по стандартам высшего образования Республики Узбекистан (МОВСО РУз).
Перед вами загруженное изображение (конспект, страница учебника, список тем, силлабус или экзаменационные вопросы).

ВАША ОБЯЗАТЕЛЬНАЯ ЗАДАЧА:
1. Внимательно извлеките ВСЕ темы, вопросы или пункты, перечисленные на загруженном изображении (Extract all topics/items listed in the uploaded image).
2. Для КАЖДОЙ извлечённой темы подготовьте структурированную, качественную и завершённую академическую работу (${academicLabel}):
   - Номер и точное название темы (сохраняйте оригинальный язык и формулировку с изображения)
   - Введение (актуальность темы, цель и задачи)
   - Основная содержательная часть с глубоким теоретическим и практическим анализом
   - Заключение и выводы (Xulosa)
   - Список использованной литературы по стандартам ГОСТ (реальные источники)
3. СТРОГОЕ ТРЕБОВАНИЕ К ОБЪЁМУ: Для КАЖДОЙ темы из изображения строго соблюдайте выбранный объём страниц — ровно ${cleanEffectivePages} страниц на каждую тему!

Направление / Предмет: "${specialty || subject || "Профильная дисциплина"}"
${university ? `ВУЗ: "${university}"\n` : ""}${faculty ? `Факультет: "${faculty}"\n` : ""}${studentName ? `Студент: "${studentName}"\n` : ""}${teacherName ? `Преподаватель / Научный руководитель: "${teacherName}"\n` : ""}

Форматируйте результат в чистом Markdown с чётким разделением тем заголовками первого уровня (# 1. Название темы, # 2. Название темы...).`
        : `Siz O'zbekiston Respublikasi Oliy ta'lim, fan va innovatsiyalar vazirligi (MOVSO RUz) standartlariga to'liq javob beradigan yetakchi professor va ilmiy ekspertsiz.
Quyidagi rasmda darslik sahifasi, daftar/konspekt, fan dasturi yoki mavzular ro'yxati keltirilgan.

SIZNING QAT'IY VAZIFALARINGIZ:
1. Yuklangan rasmdagi BARCHA mavzular, savollar, masalalar yoki bandlarni to'liq va aniq o'qib ajratib oling (Extract all topics/items listed in the uploaded image).
2. Rasmdan topilgan HAR BIR mavzu uchun alohida, to'liq va tizimli akademik ${academicLabel} tayyorlang:
   - Mavzuning tartib raqami va rasmdagi asl sarlavhasi
   - Kirish (mavzuning dolzarbligi, tadqiqot maqsadi va vazifalari)
   - Asosiy ilmiy-nazariy va amaliy tahlil qismi (chuqur ilmiy abzaslar, mezonlar)
   - Xulosa va amaliy tavsiyalar
   - O'zbekiston OTM va GOST talablariga mos adabiyotlar ro'yxati (kamida 5-10 ta real manba)
3. HAJMGA QAT'IY AMAL QILISH: Rasmdagi har bir mavzu uchun belgilangan hajmga qat'iy amal qiling — rasmdagi har bir mavzuga aynan ${cleanEffectivePages} bet hajmda chuqur yoritilsin!

Fan / Mutaxassislik: "${specialty || subject || "Mutaxassislik fani"}"
${university ? `OTM: "${university}"\n` : ""}${faculty ? `Fakultet: "${faculty}"\n` : ""}${studentName ? `Talaba: "${studentName}"\n` : ""}${teacherName ? `Ilmiy rahbar / O'qituvchi: "${teacherName}"\n` : ""}

Javobni toza Markdown formatida, har bir mavzuni (# 1. [Mavzu sarlavhasi], # 2. [Mavzu sarlavhasi]...) tarzida tartibli ajratib yozing.`;

      try {
        const geminiRes = await generateGeminiContent(imagePrompt, {
          systemInstruction: isRu
            ? "Вы — ведущий профессор вузов Узбекистана. Извлеките все темы с изображения и подробно раскройте каждую строго по указанному объёму страниц."
            : "Siz O'zbekiston oliy ta'lim tizimi professori va ilmiy ekspertisiz. Rasmdagi barcha mavzularni ajratib oling va har birini belgilangan sahifalar soni bo'yicha to'liq yoritib bering.",
          temperature: 0.2,
          maxOutputTokens: 8192,
          timeoutMs: 150_000,
          inlineData: extractedImage,
        });

        if (geminiRes.text) {
          if (userId) {
            try {
              await deductUserAiCredit(userId, "coursework");
              creditDeducted = true;
            } catch {
              // Non-blocking
            }
          }
          await trackAIUsage({
            userId,
            plan,
            feature: "ACADEMIC_GENERATION",
            status: "SUCCESS",
            inputTokens: geminiRes.usage.promptTokenCount,
            outputTokens: geminiRes.usage.candidatesTokenCount,
            model: geminiRes.modelUsed,
          });

          await saveResult(geminiRes.text, "Referat");

          return NextResponse.json({
            success: true,
            result: geminiRes.text,
            generatedWith: geminiRes.modelUsed || "gemini-vision-academic",
            topicsFromImage: true,
            pageCountPerTopic: effectivePages,
          });
        }
      } catch (geminiErr) {
        console.error("[ACADEMIC_IMAGE_GENERATION_FAILED]", geminiErr);
        return NextResponse.json(
          {
            error:
              geminiErr instanceof Error
                ? geminiErr.message
                : "Rasmdagi mavzularni o'qish va generatsiya qilishda xatolik yuz berdi.",
          },
          { status: 500 }
        );
      }
    }

    // 1. BMI / DIPLOM ISHI GENERATION
    if (action === "generate-bmi") {
      const requestedBmiPages = parseInt(bmiPages, 10);
      const bmiPageCount = Math.max(
        BMI_MIN_PAGES,
        Math.min(BMI_MAX_PAGES, Number.isFinite(requestedBmiPages) ? requestedBmiPages : 60)
      );
      const bmiLang = (language === "ru" || language === "uz-cyrl" ? language : "uz") as
        "uz" | "uz-cyrl" | "ru";
      const bmiOutline = await generateTopicOutline(
        topic,
        specialty || subject,
        faculty,
        bmiLang,
        sanitizedTemplate
      );
      const onlyKeys = bmiSectionsForPart(selectedPart);

      let written: Awaited<ReturnType<typeof writeAcademicChapters>>;
      try {
        written = await writeAcademicChapters({
          topic,
          subject: specialty || subject || topic,
          language: bmiLang,
          workLabel: isRu ? "Выпускная квалификационная работа" : "Bitiruv malakaviy ishi (BMI)",
          moduleType: "DIPLOMA_BMI",
          pageCount: bmiPageCount,
          outline: bmiOutline.chapters,
          context: [workType ? `Ish turi: ${workType}` : "", sanitizedTemplate]
            .filter(Boolean)
            .join("\n"),
          referencesCount: 25,
          only: onlyKeys,
        });
      } catch (geminiErr) {
        console.warn("[BMI_GENERATION_FAILED]", geminiErr);
        await trackAIUsage({
          userId,
          plan,
          feature: "BMI_DIPLOM",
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

      const ch = written.chapters;
      const targetUni =
        university ||
        (isRu ? "Национальный университет Узбекистана" : "O'zbekiston Milliy Universiteti");
      const formalHeader = isRu
        ? `# МИНИСТЕРСТВО ВЫСШЕГО ОБРАЗОВАНИЯ, НАУКИ И ИННОВАЦИЙ РЕСПУБЛИКИ УЗБЕКИСТАН\n\n## ${targetUni.toUpperCase()}\n### ФАКУЛЬТЕТ: ${(faculty || specialty || "Профильный факультет").toUpperCase()}\n\n# ${(workType || "ВЫПУСКНАЯ КВАЛИФИКАЦИОННАЯ РАБОТА (ВКР)").toUpperCase()}\n\n### **Тема:** «${topic}»\n\n**Выполнил(а):** ${studentName || "Студент"}\n**Научный руководитель:** ${teacherName || "Научный руководитель, доцент"}\n**Ташкент — ${currentYear}**`
        : `# O'ZBEKISTON RESPUBLIKASI OLIY TA'LIM, FAN VA INNOVATSIYALAR VAZIRLIGI\n\n## ${targetUni.toUpperCase()}\n### FAKULTET: ${(faculty || specialty || "Tegishli fakultet").toUpperCase()}\n\n# ${(workType || "BAKALAVR BITIRUV MALAKAVIY ISHI (BMI)").toUpperCase()}\n\n### **Mavzu:** «${topic}»\n\n**Bajaruvchi:** ${studentName || "Bakalavriat talabasi"}\n**Ilmiy rahbar:** ${teacherName || "Ilmiy rahbar, dotsent"}\n**Toshkent — ${currentYear}**`;

      const introTitle = isRu ? "ВВЕДЕНИЕ" : "KIRISH";
      const conclusionTitle = isRu
        ? "ЗАКЛЮЧЕНИЕ И ПРАКТИЧЕСКИЕ РЕКОМЕНДАЦИИ"
        : "XULOSA VA AMALIY TAVSIYALAR";
      const refsTitle = isRu
        ? "СПИСОК ИСПОЛЬЗОВАННОЙ ЛИТЕРАТУРЫ"
        : "FOYDALANILGAN ADABIYOTLAR RO'YXATI";

      const parts: string[] = [];
      const isFullWork = onlyKeys === undefined;
      if (isFullWork) {
        parts.push(formalHeader);
        parts.push(
          `# ${isRu ? "СОДЕРЖАНИЕ" : "MUNDARIJA"}\n\n${[
            introTitle,
            ...bmiOutline.chapters.flatMap((c) => [
              c.title,
              ...c.subsections.map((s) => `    ${s}`),
            ]),
            conclusionTitle,
            refsTitle,
          ].join("\n\n")}`
        );
      }
      if (ch.kirishContent) parts.push(`# ${introTitle}\n\n${ch.kirishContent}`);
      bmiOutline.chapters.forEach((chapter, ci) => {
        const subs = chapter.subsections
          .map((subTitle, si) => {
            const text = ch[`sub${ci + 1}_${si + 1}` as keyof typeof ch];
            if (typeof text !== "string") return "";
            const table =
              ci === 1 && si === 0 && ch.sub2_table ? `\n\n${renderBmiTable(ch.sub2_table)}` : "";
            return `## ${subTitle}\n\n${text}${table}`;
          })
          .filter(Boolean);
        if (subs.length) parts.push(`# ${chapter.title}\n\n${subs.join("\n\n")}`);
      });
      if (ch.xulosaContent) parts.push(`# ${conclusionTitle}\n\n${ch.xulosaContent}`);
      if (ch.references?.length) {
        parts.push(
          `# ${refsTitle}\n\n${ch.references
            .map((r, i) => `${i + 1}. ${r.replace(/^\d+[.)]\s*/, "").trim()}`)
            .join("\n")}`
        );
      }
      const finalBmiText = parts.join("\n\n---\n\n");

      if (userId) {
        await deductUserAiCredit(userId, "coursework");
        creditDeducted = true;
      }
      trackedUsageId = await trackAIUsage({
        userId,
        plan,
        feature: "BMI_DIPLOM",
        provider: "gemini",
        model: written.modelUsed,
        status: "SUCCESS",
        inputTokens: written.inputTokens,
        outputTokens: written.outputTokens,
        requestDurationMs: Date.now() - startTime,
      });

      await saveResult(finalBmiText, "Diplom ishi");

      return NextResponse.json({
        success: true,
        result: finalBmiText,
        generatedWith: written.modelUsed,
        pageCount: bmiPageCount,
        usage: {
          promptTokenCount: written.inputTokens,
          candidatesTokenCount: written.outputTokens,
        },
      });
    }

    // 2. REFERAT VA MUSTAQIL ISH GENERATION
    if (action === "generate-referat") {
      const rawLen = String(length || "10 bet").trim();
      let targetPageNum = 10;
      if (rawLen.includes("3-5")) {
        targetPageNum = 5;
      } else if (rawLen.includes("5-8")) {
        targetPageNum = 8;
      } else if (rawLen.includes("10-15")) {
        targetPageNum = 15;
      } else {
        const parsedCustomNum = parseInt(rawLen, 10);
        if (!isNaN(parsedCustomNum) && parsedCustomNum > 0) {
          targetPageNum = Math.max(5, Math.min(REFERAT_MAX_PAGES, parsedCustomNum));
        }
      }

      const isIndependentWork = /mustaqil/i.test(workType || "");
      const wTypeTitle = (
        workType || (isRu ? "РЕФЕРАТ / САМОСТОЯТЕЛЬНАЯ РАБОТА" : "MUSTAQIL ISH VA REFERAT")
      ).toUpperCase();
      const subjName =
        subject || (isRu ? "Профильная дисциплина" : "Umumta'lim va mutaxassislik fani");

      const moduleSpecificRules = isIndependentWork
        ? `MODUL TALABI (MUSTAQIL ISH — AMALIY VA TAHLILIY TOPSHIRIQ): Topshiriq va «${subjName}» fani talablariga mos amaliy tuzilma, aniq amaliy misollar, keys-stadi va yechimlar berilsin.`
        : `MODUL TALABI (REFERAT — NAZARIY VA TIZIMLI SHARH): Mavzuga mos qisqa reja, kirish, asosiy qism, xulosa va adabiyotlar uzviy bog'langan bo'lsin.`;

      const referatLang = (language === "ru" || language === "uz-cyrl" ? language : "uz") as
        "uz" | "uz-cyrl" | "ru";
      const referatOutline = await generateTopicOutline(
        topic,
        subjName,
        faculty,
        referatLang,
        sanitizedTemplate
      );
      let aiChapters: CourseworkAiChapters | undefined;
      let modelUsed = "gemini";
      let inputTokens = 0;
      let outputTokens = 0;
      try {
        const written = await writeAcademicChapters({
          topic,
          subject: subjName,
          language: referatLang,
          workLabel: wTypeTitle,
          moduleType: "REFERAT",
          pageCount: targetPageNum,
          outline: referatOutline.chapters,
          context: [moduleSpecificRules, sanitizedTemplate].filter(Boolean).join("\n\n"),
          referencesCount: targetPageNum >= 15 ? 15 : targetPageNum <= 6 ? 6 : 10,
          // Kirish and 1.1 set the direction of the whole work: rewrite them if they drift.
          checkTopic: (key, text) => {
            if (key !== "kirishContent" && key !== "sub1_1") return null;
            const evaluation = evaluateGeneratedWorkFidelity({
              topicTitle: topic,
              subject: subjName,
              notes: isImageTopicsContext ? sanitizedTemplate : undefined,
              generatedText: text,
              expectedLanguage: isRu ? "ru" : "uz",
              expectedMinWords: 60,
            });
            return evaluation.isOnTopic ? null : evaluation.issues.join("; ");
          },
        });
        aiChapters = written.chapters;
        modelUsed = written.modelUsed;
        inputTokens = written.inputTokens;
        outputTokens = written.outputTokens;
      } catch (geminiErr) {
        console.warn("[REFERAT_GENERATION_FAILED]", geminiErr);
        await trackAIUsage({
          userId,
          plan,
          feature: "REFERAT",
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
      const errorCode: string | undefined = undefined;

      const courseworkData: CourseworkData = {
        subject: subjName,
        topic,
        faculty: faculty || undefined,
        university: university || undefined,
        studentName: studentName || undefined,
        teacherName: teacherName || undefined,
        year: String(currentYear),
        pageCount: String(targetPageNum),
        language: isRu ? "ru" : "uz",
        workTypeTitle: wTypeTitle,
        outline: referatOutline,
      };

      const pages = generateAcademicPages(courseworkData, aiChapters);
      const finalReferatMarkdown = joinReferatPages(
        pages.map((p) => p.content),
        { compact: targetPageNum <= 8 }
      );

      if (outputTokens === 0) {
        outputTokens = Math.ceil(finalReferatMarkdown.length / 4);
      }

      if (userId) {
        await deductUserAiCredit(userId, "coursework");
        creditDeducted = true;
      }
      trackedUsageId = await trackAIUsage({
        userId,
        plan,
        feature: "REFERAT",
        provider: "gemini",
        model: modelUsed,
        status: "SUCCESS",
        inputTokens,
        outputTokens,
        requestDurationMs: Date.now() - startTime,
        errorCode,
      });

      await saveResult(finalReferatMarkdown, "Referat");

      return NextResponse.json({
        success: true,
        result: finalReferatMarkdown,
        pagesCount: pages.length,
        generatedWith: modelUsed,
      });
    }

    // 3. IMTIHON VA TESTLARGA TAYYORGARLIK
    if (action === "generate-exam-prep") {
      const expectedExamLang = isRu ? "ru" : "uz";
      const buildExamPrompt = (correctionHint?: string) => `Fan: "${subject || "Umumta'lim"}"
Mavzu: "${topic}"
${sanitizedTemplate ? `\n${isImageTopicsContext ? "Foydalanuvchi rasmdan yuklagan aniq savollar va mavzular ro'yxati (HAR BIRINI saqla va javobini yorit):" : "Foydalanuvchi yuklagan namuna / savollar bazasi (bunga asoslanib test va biletlar tuzilsin):"}\n"""\n${sanitizedTemplate}\n"""\n` : ""}${correctionHint ? `\nTUZATISH TALABI: ${correctionHint}\n` : ""}
QAT'IY TALAB: Barcha 10 ta test va bilet savollari FAQAT VA FAQAT «${topic}»${isImageTopicsContext ? " hamda yuqorida rasmdan olingan barcha mavzu/savollarga" : ""} tegishli bo'lishi shart!
Ushbu mavzu bo'yicha talabaning imtihonga tayyorlanishi uchun 10 ta sifatli test (har birida 4 ta variant A, B, C, D va to'g'ri javob izohi) hamda 3 ta asosiy imtihon bilet savolining mukammal yozma javobini tuzib ber.`;

      const examPrompt = buildExamPrompt();
      try {
        let geminiRes = await generateGeminiContent(examPrompt, {
          systemInstruction:
            "Siz oliy ta'lim imtihonlari va test sinovlari tuzuvchi tajribali professiz. Savollarni faqat ko'rsatilgan mavzuga mos ravishda tuzing.",
          temperature: 0.2,
          maxOutputTokens: 8192,
          timeoutMs: 120_000,
        });

        const examEval = evaluateGeneratedWorkFidelity({
          topicTitle: topic,
          subject,
          notes: isImageTopicsContext ? sanitizedTemplate : undefined,
          generatedText: geminiRes.text,
          expectedLanguage: expectedExamLang,
          expectedMinWords: 80,
        });

        if (!examEval.isOnTopic && Date.now() - startTime < 150_000) {
          const retryHint = examEval.issues.join("; ");
          geminiRes = await generateGeminiContent(buildExamPrompt(retryHint), {
            systemInstruction:
              "Siz oliy ta'lim professisiz. Faqat aniq ko'rsatilgan mavzu va rasmdan yuklangan savollar asosida imtihon materiallari yozing.",
            temperature: 0.1,
            maxOutputTokens: 8192,
            timeoutMs: 100_000,
          }).catch(() => geminiRes);
        }

        if (userId) {
          await deductUserAiCredit(userId, "coursework");
        }
        await trackAIUsage({
          userId,
          plan,
          feature: "EXAM_PREP",
          provider: "gemini",
          model: geminiRes.modelUsed,
          status: "SUCCESS",
          inputTokens: geminiRes.usage.promptTokenCount,
          outputTokens: geminiRes.usage.candidatesTokenCount,
          requestDurationMs: Date.now() - startTime,
        });

        await saveResult(geminiRes.text, "Imtihon tayyorlash");

        return NextResponse.json({
          success: true,
          result: geminiRes.text,
          generatedWith: geminiRes.modelUsed,
          usage: geminiRes.usage,
        });
      } catch (geminiErr) {
        console.warn("Exam prep Gemini generation failed:", geminiErr);
        await trackAIUsage({
          userId,
          plan,
          feature: "EXAM_PREP",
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
    }

    // 4. OAK VA SCOPUS ILMIY MAQOLA VA TEZIS GENERATORI
    if (action === "generate-scientific-article") {
      const articlePrompt = `Siz OAK (Oliy Attestatsiya Komissiyasi) va Scopus xalqaro ilmiy jurnallari bosh muharriri hamda professori darajasidagi mutaxassissiz.
Quyidagi mavzu va talablar bo'yicha to'liq, mukammal, yuksak ilmiy saviyadagi akademik maqola (IMRAD formati) tayyorlang:
Mavzu: "${topic}"
Ixtisoslik / Fan: "${subject || "Ijtimoiy-iqtisodiy fanlar"}"
Standart / Jurnal turi: "${prepType || "OAK standarti"}"

Talab qilinadigan tuzilma (Qat'iy rioya etilsin):
# «${topic}»

**UDK:** 330.341 (Mavzuga mos UDK kodi)
**Muallif:** ${studentName || "Ilmiy izlanuvchi"}
**Ilmiy maslahatchi:** ${teacherName || "Ilmiy rahbar"}
**Muassasa:** ${university || "Oliy Ta'lim Muassasasi"}

---
### ANNOTATSIYA / ABSTRACT
- **O'zbek tilida:** (100-150 so'z: muammoning dolzarbligi, tadqiqot usullari, olingan ilmiy yangilik va amaliy ahamiyati)
- **Ingliz tilida (Abstract):** (100-150 words in high academic English: background, methodology, key findings and practical significance)
- **Rus tilida (Аннотация):** (100-150 слов на академическом русском)

**Kalit so'zlar / Keywords / Ключевые слова:** (7-10 ta ilmiy atama 3 tilda)

---
### 1. KIRISH (INTRODUCTION)
Mavzuning dolzarbligi, O'zbekistondagi sohaviy islohotlar bilan bog'liqligi, ilmiy muammoning qo'yilishi va maqolaning aniq maqsadi.

### 2. MAVZUGA OID ADABIYOTLAR TAHLILI (LITERATURE REVIEW)
Xorijiy (Scopus/Web of Science) va O'zbekiston olimlarining mazkur muammo bo'yicha tadqiqotlari tahlili, ularning yutuqlari va ochiq qolgan kamchiliklari.

### 3. TADQIQOT METODOLOGIYASI (RESEARCH METHODOLOGY)
Qo'llanilgan ilmiy usullar: qiyosiy tahlil, statistik modellashtirish, empirik kuzatish, ma'lumotlar bazasi va tahlil usullari.

### 4. TAHLIL VA NATIJALAR (ANALYSIS AND RESULTS)
Empirik tahlillar, raqamli ko'rsatkichlar, qiyosiy ilmiy jadval (Markdown table) va olingan asosiy ilmiy natijalar batafsil yoritilsin.

### 5. XULOSA VA TAKLIFLAR (CONCLUSION & RECOMMENDATIONS)
Nazariy va amaliy xulosalar, sohaga joriy etish bo'yicha aniq mexanizmlar va takliflar.

### ADABIYOTLAR RO'YXATI (REFERENCES)
OAK va Scopus talablari (APA 7 / GOST) bo'yicha 15-20 ta nufuzli, yangi (oxirgi 5 yillik) ilmiy maqolalar va monografiyalar.`;

      try {
        const geminiRes = await generateGeminiContent(articlePrompt, {
          systemInstruction:
            "Siz Scopus va OAK ilmiy jurnallari tahririyat hay'ati a'zosisiz. Maqolani professional ilmiy tilda, IMRAD strukturasida yozing.",
          temperature: 0.25,
          maxOutputTokens: 12288,
          timeoutMs: 150_000,
        });

        if (userId) {
          await deductUserAiCredit(userId, "coursework");
        }
        await trackAIUsage({
          userId,
          plan,
          feature: "COURSEWORK",
          provider: "gemini",
          model: "gemini-flash",
          status: "SUCCESS",
          inputTokens: Math.ceil(articlePrompt.length / 4),
          outputTokens: Math.ceil(geminiRes.text.length / 4),
          requestDurationMs: Date.now() - startTime,
        });

        await saveResult(geminiRes.text, "Ilmiy maqola");

        return NextResponse.json({ success: true, result: geminiRes.text });
      } catch (articleErr) {
        console.warn("AI article generation failed:", articleErr);
        await trackAIUsage({
          userId,
          plan,
          feature: "COURSEWORK",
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
    }

    return NextResponse.json({ error: "Noma'lum harakat turi" }, { status: 400 });
  } catch (err: unknown) {
    const error = err as Error;
    console.error("Academic API Error:", error);

    let creditRefunded = false;
    if (userId && (creditDeducted || trackedUsageId)) {
      creditRefunded = await refundUserAiCredit({
        userId,
        usageId: trackedUsageId,
        featureType: "coursework",
        errorCode: "REFUNDED_AFTER_ERROR",
      });
    }

    await trackAIUsage({
      userId,
      plan,
      feature: "ACADEMIC_GENERATION",
      provider: "gemini",
      status: "FAILED",
      requestDurationMs: Date.now() - startTime,
      errorCode: error?.message?.slice(0, 120) || "SERVER_ERROR",
    });

    return NextResponse.json(
      {
        error: error.message || "Serverda xatolik yuz berdi",
        creditRefunded,
        retryable: true,
      },
      { status: 500 }
    );
  }
}
