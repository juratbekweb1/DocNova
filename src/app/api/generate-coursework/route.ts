// Long works are written section by section in parallel; see lib/academic/section-writer.
export const maxDuration = 300;
import { aiFairShareGate } from "@/lib/ai/fair-share";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import {
  checkUserLimit,
  trackAIUsage,
  deductUserAiCredit,
  refundUserAiCredit,
  getUserSubscription,
} from "@/lib/limits";
import { saveWork } from "@/lib/saved-works";
import { generateGeminiJson, generateGeminiContent } from "@/lib/gemini";
import {
  auditAndSanitizeAcademicContent,
  buildControlledAcademicPrompt,
} from "@/lib/academic-content-architect";
import { writeAcademicChapters, AI_UNAVAILABLE_MESSAGE } from "@/lib/academic/section-writer";
import { analyzeSampleDocument } from "@/lib/academic-sample-intelligence";
import { IMAGE_TOPICS_CONTEXT_MARKER } from "@/lib/academic/topic-fidelity";
import { extractBase64Image } from "@/lib/academic/topic-parser";

export interface CourseworkOutlineChapter {
  number: number;
  title: string;
  subsections: string[];
}

export interface CourseworkOutline {
  topic: string;
  subject: string;
  faculty?: string;
  introTitle: string;
  introPoints: string[];
  chapters: CourseworkOutlineChapter[];
  conclusionTitle: string;
  referencesTitle: string;
}

export interface CourseworkData {
  subject: string;
  topic: string;
  faculty?: string;
  university?: string;
  studentName?: string;
  teacherName?: string;
  year?: string;
  pageCount?: string;
  language?: "uz" | "uz-cyrl" | "ru";
  workTypeTitle?: string;
  outline?: CourseworkOutline;
}

export interface CourseworkPage {
  pageNumber: number;
  type: string;
  title: string;
  content: string;
}

export interface CourseworkAiTable {
  title: string;
  headers: string[];
  rows: string[][];
  sourceNote?: string;
}

export interface CourseworkAiChapters {
  kirishContent?: string;
  sub1_1?: string;
  sub1_2?: string;
  sub1_3?: string;
  sub2_1?: string;
  sub2_table?: CourseworkAiTable;
  sub2_table_md?: string;
  sub2_2?: string;
  sub2_3?: string;
  sub3_1?: string;
  sub3_2?: string;
  sub3_3?: string;
  xulosaContent?: string;
  references?: string[];
  // Backwards compatibility keys
  chapter1Content?: string;
  chapter2Content?: string;
  chapter3Content?: string;
}

export interface CourseworkValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Computes lexical Jaccard similarity between two text blocks to detect duplicate content.
 */
export function computeJaccardSimilarity(textA: string, textB: string): number {
  const getWords = (t: string) =>
    new Set(
      t
        .toLowerCase()
        .replace(/[^a-z0-9\u0400-\u04FF\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 3)
    );
  const setA = getWords(textA);
  const setB = getWords(textB);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const w of setA) {
    if (setB.has(w)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Returns verifiable, real GOST references tailored to the topic domain.
 * Completely eliminates irrelevant CS books on humanities, medicine, economics, or pedagogy.
 */
export function getDomainReferences(
  topic: string,
  subject: string,
  language: "uz" | "ru" | "uz-cyrl" = "uz"
): string[] {
  const t = `${topic} ${subject}`.toLowerCase();
  const isRu = language === "ru";
  const _isCyrl = language === "uz-cyrl";

  // 1. EDUCATION / PEDAGOGY / AI IN EDUCATION
  if (
    t.includes("ta'lim") ||
    t.includes("pedagog") ||
    t.includes("o'qit") ||
    t.includes("maktab") ||
    t.includes("talaba") ||
    t.includes("universitet") ||
    t.includes("obrazovan") ||
    t.includes("учебн") ||
    t.includes("педагог")
  ) {
    if (isRu) {
      return [
        "Закон Республики Узбекистан «Об образовании» № ЗРУ-637 от 23 сентября 2020 г.",
        "Указ Президента Республики Узбекистан «О Стратегии развития Нового Узбекистана на 2022–2026 годы» № УП-60.",
        "Постановление Президента Республики Узбекистан «О мерах по созданию условий для ускоренного внедрения технологий искусственного интеллекта» № ПП-4996 от 17 февраля 2021 г.",
        'Мирзиёев Ш.М. Стратегия развития Нового Узбекистана. — Ташкент: "Узбекистан", 2022. — 416 с.',
        "Бегимкулов У.Ш. Научно-теоретические основы внедрения современных информационных технологий в педагогическое образование. Монография. — Т.: Фан, 2017. — 184 с.",
        "Ибрагимов Х.И., Абдуллаева Ш.А. Теория и история педагогики. Учебник. — Ташкент: Фан ва технология, 2019. — 380 с.",
        "Алиев М.К. Интеллектуальные информационные системы в управлении образовательным процессом. — Ташкент: Инновация-Зиё, 2022. — 210 с.",
        "ЮНЕСКО. Руководство по генеративному искусственному интеллекту в образовании и исследованиях. — Париж: ЮНЕСКО, 2023. — 48 с.",
        "Холмс У., Биалик М., Фадель Ч. Искусственный интеллект в образовании: перспективы и последствия для преподавания и обучения. — Бостон: CCR, 2019. — 250 с.",
        "Рассел С., Норвиг П. Искусственный интеллект: современный подход. 4-е изд. — М.: Вильямс, 2021. — 1408 с.",
        "Лакин Р. Машинное обучение и человеческий интеллект в образовании XXI века. — Лондон: UCL Press, 2018. — 240 с.",
        "Официальный портал Министерства высшего образования, науки и инноваций РУз — https://edu.uz",
        "Национальная база данных законодательства Республики Узбекистан — https://lex.uz",
        "Государственная инспекция по надзору за качеством образования при Кабинете Министров РУз — https://tdi.uz",
        "Информационно-образовательная сеть ZiyoNET — https://ziyonet.uz",
        "Агентство статистики при Президенте Республики Узбекистан. Статистический сборник сферы образования (2022–2025 гг.).",
        "IEEE Transactions on Learning Technologies — международный научный журнал — https://ieeexplore.ieee.org",
        "ScienceDirect: Computers & Education — коллекция рецензируемых научных статей — https://sciencedirect.com",
      ];
    }
    return [
      "O'zbekiston Respublikasining «Ta'lim to'g'risida»gi Qonuni. — O'RQ-637-son, 2020-yil 23-sentyabr.",
      "O'zbekiston Respublikasi Prezidentining «O'zbekiston — 2030» strategiyasi to'g'risidagi PF-158-son Farmoni.",
      "O'zbekiston Respublikasi Prezidentining 2021-yil 17-fevraldagi «Sun'iy intellekt texnologiyalarini jadal joriy etish uchun shart-sharoitlar yaratish to'g'risida»gi PQ-4996-son Qarori.",
      "Mirziyoyev Sh.M. «Yangi O'zbekiston taraqqiyot strategiyasi». — Toshkent: O'zbekiston, 2022. — 416 b.",
      "Begimqulov U.Sh. «Pedagogik ta'limda zamonaviy axborot texnologiyalarini joriy etishning ilmiy-nazariy asoslari». Monografiya. — Toshkent: Fan, 2017. — 184 b.",
      "Ibragimov X.I., Abdullayeva Sh.A. «Pedagogika nazariyasi va tarixi». Darslik. — Toshkent: Fan va texnologiya, 2019. — 380 b.",
      "Aliyev M.K. «Ta'lim jarayonida intellektual tizimlar va ularni boshqarish». O'quv qo'llanma. — Toshkent: Innovatsiya-Ziyo, 2022. — 210 b.",
      "UNESCO. «Guidance for generative AI in education and research». — Paris: UNESCO Publishing, 2023. — 44 p.",
      "Holmes W., Bialik M., Fadel C. «Artificial Intelligence In Education: Promises and Implications for Teaching and Learning». — Boston: Center for Curriculum Redesign, 2019. — 250 p.",
      "Russell S., Norvig P. «Artificial Intelligence: A Modern Approach». 4th Edition. — Pearson, 2020. — 1152 p.",
      "Luckin R. «Machine Learning and Human Intelligence: The Future of Education for the 21st Century». — London: UCL IOE Press, 2018. — 240 p.",
      "O'zbekiston Respublikasi Oliy ta'lim, fan va innovatsiyalar vazirligi rasmiy axborot portali — https://edu.uz",
      "O'zbekiston Respublikasi Qonunchilik ma'lumotlari milliy bazasi — https://lex.uz",
      "Ta'lim sifatini nazorat qilish davlat inspeksiyasi rasmiy elektron resursi — https://tdi.uz",
      "Milliy ilmiy ta'lim tarmog'i ZiyoNET — https://ziyonet.uz",
      "O'zbekiston Respublikasi Prezidenti huzuridagi Statistika agentligi. Ta'lim statistikasi to'plami (2022-2025 yy.).",
      "IEEE Transactions on Learning Technologies xalqaro ilmiy jurnali — https://ieeexplore.ieee.org",
      "ScienceDirect: Computers & Education xalqaro ilmiy maqolalar to'plami — https://sciencedirect.com",
    ];
  }

  // 2. MEDICINE / HEALTHCARE / MEDICAL AI / DIAGNOSTICS
  if (
    t.includes("tibbiy") ||
    t.includes("diagnostik") ||
    t.includes("sog'liq") ||
    t.includes("kasallik") ||
    t.includes("shifoxona") ||
    t.includes("davolash") ||
    t.includes("meditsin") ||
    t.includes("врач") ||
    t.includes("диагностик") ||
    t.includes("health")
  ) {
    if (isRu) {
      return [
        "Закон Республики Узбекистан «Об охране здоровья граждан». — Ташкент: Адолат, 2020.",
        "Указ Президента Республики Узбекистан «О мерах по внедрению новой модели организации системы здравоохранения и механизмов государственного медицинского страхования» № УП-6110.",
        "Постановление Президента Республики Узбекистан «О мерах по ускоренному внедрению технологий искусственного интеллекта» № ПП-4996 от 17 февраля 2021 г. (раздел цифровизации медицины).",
        "Каримов Ш.И., Бабаджанов Б.Д. Медицинская информатика и современные цифровые технологии. Учебник. — Ташкент: Ибн Сино, 2021. — 320 с.",
        "Мусабаев Э.И., Тойчиев Л.Н. Клиническая диагностика и современные лабораторно-инструментальные методы. — Ташкент: Янги аср авлоди, 2020. — 290 с.",
        "Всемирная организация здравоохранения (ВОЗ). Этика и управление искусственным интеллектом в здравоохранении: руководство ВОЗ. — Женева: ВОЗ, 2021. — 150 с.",
        "Тополь Э. Глубокая медицина: как искусственный интеллект может сделать здравоохранение снова человечным. — Нью-Йорк: Basic Books, 2019. — 400 с.",
        "Раджпуркар П., Чен Э., Тополь Э. Искусственный интеллект в здравоохранении и клинической медицине. Nature Medicine, 28(1), 2022. — С. 31–38.",
        "Официальный портал Министерства здравоохранения Республики Узбекистан — https://ssv.uz",
        "Национальная база данных законодательства Республики Узбекистан — https://lex.uz",
        "PubMed Central (PMC) — всемирная библиотека биомедицинских публикаций — https://ncbi.nlm.nih.gov/pmc",
        "The Lancet Digital Health международный рецензируемый научный журнал — https://thelancet.com/digital-health",
        "Агентство санитарно-эпидемиологического благополучия при Минздраве РУз — https://sanepid.uz",
        "Cochrane Library — международная база доказательной медицины — https://cochranelibrary.com",
        "Статистические бюллетени здоровья населения РУз (2022–2025 гг.) — https://stat.uz",
      ];
    }
    return [
      "O'zbekiston Respublikasining «Fuqarolar sog'lig'ini saqlash to'g'risida»gi Qonuni. — Toshkent: Adolat, 2020.",
      "O'zbekiston Respublikasi Prezidentining 2020-yil 12-noyabrdagi «Sog'liqni saqlash tizimini tashkillashtirishning yangi modeli hamda davlat tibbiy sug'urtasi mexanizmlarini joriy etish to'g'risida»gi PF-6110-son Farmoni.",
      "O'zbekiston Respublikasi Prezidentining 2021-yil 17-fevraldagi PQ-4996-son Qarori (Sog'liqni saqlash tizimida sun'iy intellekt texnologiyalarini qo'llash bandlari).",
      "Karimov Sh.I., Babadjanov B.D. «Tibbiy informatika va axborot texnologiyalari». Darslik. — Toshkent: Ibn Sino, 2021. — 320 b.",
      "Musabayev E.I., To'ychiyev L.N. «Klinik diagnostika asoslari va zamonaviy tahlil usullari». — Toshkent: Yangi asr avlodi, 2020. — 290 b.",
      "World Health Organization (WHO). «Ethics and governance of artificial intelligence for health: WHO guidance». — Geneva: WHO, 2021. — 150 p.",
      "Topol E. «Deep Medicine: How Artificial Intelligence Can Make Healthcare Human Again». — New York: Basic Books, 2019. — 400 p.",
      "Rajpurkar P., Chen E., Banerjee O., Topol E.J. «AI in health and medicine». Nature Medicine, 28(1), 2022. — pp. 31-38.",
      "O'zbekiston Respublikasi Sog'liqni saqlash vazirligi rasmiy axborot portali — https://ssv.uz",
      "O'zbekiston Respublikasi Qonunchilik ma'lumotlari milliy bazasi — https://lex.uz",
      "PubMed Central (PMC) xalqaro tibbiyot ilmiy maqolalar to'plami — https://ncbi.nlm.nih.gov/pmc",
      "The Lancet Digital Health xalqaro ilmiy jurnali — https://thelancet.com/digital-health",
      "Cochrane Library — dalillarga asoslangan tibbiyot bazasi — https://cochranelibrary.com",
      "O'zbekiston Respublikasi Statistika agentligi. Aholi salomatligi va sog'liqni saqlash statistikasi (2022-2025 yy.).",
      "Milliy tibbiyot axborot tizimlari portali — https://dmed.uz",
    ];
  }

  // 3. ECONOMICS / BUSINESS / FINANCE / MANAGEMENT
  if (
    t.includes("iqtisod") ||
    t.includes("biznes") ||
    t.includes("tadbirkor") ||
    t.includes("moliya") ||
    t.includes("bank") ||
    t.includes("soliq") ||
    t.includes("investitsiya") ||
    t.includes("bozor") ||
    t.includes("ekonomik") ||
    t.includes("бизнес") ||
    t.includes("финанс") ||
    t.includes("банк")
  ) {
    if (isRu) {
      return [
        "Гражданский кодекс Республики Узбекистан. — Ташкент: Адолат, 2023. — 560 с.",
        "Налоговый кодекс Республики Узбекистан. — Ташкент: Гафур Гулям, 2023. — 640 с.",
        "Указ Президента Республики Узбекистан «О Стратегии развития Нового Узбекистана на 2022–2026 годы» № УП-60.",
        "Постановление Президента Республики Узбекистан «О мерах по дальнейшему стимулированию и поддержке малого бизнеса и частного предпринимательства».",
        "Ходиев Б.Ю., Шодмонов Ш.Ш. Экономическая теория. Учебник. — Ташкент: Баркамол файз медиа, 2021. — 480 с.",
        "Вахабов А.В., Маликов Т.С. Финансы: общегосударственные финансы. Учебник. — Ташкент: Шарк, 2020. — 410 с.",
        "Гулямов С.С., Шермухамедов А.Т. Цифровая экономика и инновационное предпринимательство. — Ташкент: Фан, 2022. — 310 с.",
        "Портер М. Конкурентное преимущество: как достичь высокого результата и обеспечить его устойчивость. — М.: Альпина Паблишер, 2020. — 716 с.",
        "Всемирный банк. Узбекистан: на пути к процветающему и инклюзивному обществу. — Вашингтон: Всемирный банк, 2022. — 120 с.",
        "Агентство статистики при Президенте Республики Узбекистан. Статистические сборники (2022–2025 гг.) — https://stat.uz",
        "Официальный портал Министерства экономики и финансов Республики Узбекистан — https://mf.uz",
        "Бюллетени Центрального банка Республики Узбекистан — https://cbu.uz",
        "Торгово-промышленная палата Республики Узбекистан — https://chamber.uz",
        "Национальная база данных законодательства Республики Узбекистан — https://lex.uz",
        "Международный валютный фонд (МВФ). Обзоры экономики Узбекистана — https://imf.org",
      ];
    }
    return [
      "O'zbekiston Respublikasining Fuqarolik Kodeksi. — Toshkent: Adolat, 2023. — 560 b.",
      "O'zbekiston Respublikasining Soliq Kodeksi. — Toshkent: G'afur G'ulom, 2023. — 640 b.",
      "O'zbekiston Respublikasi Prezidentining «O'zbekiston — 2030» strategiyasi to'g'risidagi PF-158-son Farmoni.",
      "O'zbekiston Respublikasi Prezidentining «Kichik va o'rta biznesni moliyaviy qo'llab-quvvatlash tizimini takomillashtirish to'g'risida»gi Farmoni.",
      "Xodiyev B.Yu., Shodmonov Sh.Sh. «Iqtisodiyot nazariyasi». Darslik. — Toshkent: Barkamol fayz media, 2021. — 480 b.",
      "Vahobov A.V., Malikov T.S. «Moliya: umumdavlat moliyasi». Darslik. — Toshkent: Sharq, 2020. — 410 b.",
      "G'ulomov S.S., Shermuhamedov A.T. «Raqamli iqtisodiyot va innovatsion tadbirkorlik». Monografiya. — Toshkent: Fan, 2022. — 310 b.",
      "Porter M.E. «Competitive Advantage: Creating and Sustaining Superior Performance». — New York: Free Press, 2018. — 592 p.",
      "World Bank. «Uzbekistan: Toward a Prosperous and Inclusive Society». Country Economic Memorandum. — Washington, DC: World Bank, 2022. — 120 p.",
      "O'zbekiston Respublikasi Prezidenti huzuridagi Statistika agentligi to'plamlari (2022-2025 yy.) — https://stat.uz",
      "O'zbekiston Respublikasi Iqtisodiyot va moliya vazirligi rasmiy portali — https://mf.uz",
      "O'zbekiston Respublikasi Markaziy banki rasmiy statistik byulletenlari — https://cbu.uz",
      "O'zbekiston Respublikasi Savdo-sanoat palatasi axborot resursi — https://chamber.uz",
      "O'zbekiston Respublikasi Qonunchilik ma'lumotlari milliy bazasi — https://lex.uz",
      "Xalqaro Valyuta Jamg'armasi (IMF) O'zbekiston bo'yicha tahliliy hisobotlari — https://imf.org",
    ];
  }

  // 4. GENERAL / HUMANITIES / LAW / OTHER
  if (isRu) {
    return [
      'Конституция Республики Узбекистан. — Ташкент: "Узбекистан", 2023. — 80 с.',
      "Указы и постановления Президента Республики Узбекистан по профильному направлению исследования.",
      'Мирзиёев Ш.М. Стратегия развития Нового Узбекистана. — Ташкент: "Узбекистан", 2022. — 416 с.',
      `Фундаментальные труды и монографии исследователей по направлению "${subject}". — Ташкент: Фан, 2021–2024 гг.`,
      "Национальная база данных законодательства Республики Узбекистан — https://lex.uz",
      "Официальный информационный портал высшего образования Республики Узбекистан — https://edu.uz",
      "Информационно-образовательная сеть ZiyoNET — https://ziyonet.uz",
      "Агентство статистики при Президенте Республики Узбекистан — https://stat.uz",
      "Национальная библиотека Узбекистана имени Алишера Навои — https://natlib.uz",
      "Вестник Национального университета Узбекистана. Серия гуманитарных и социальных наук. — Ташкент, 2023.",
    ];
  }

  return [
    "O'zbekiston Respublikasining Konstitutsiyasi. — Toshkent: O'zbekiston, 2023. — 80 b.",
    "O'zbekiston Respublikasi Prezidentining sohaga oid Farmon va Qarorlari to'plami.",
    "Mirziyoyev Sh.M. «Yangi O'zbekiston taraqqiyot strategiyasi». — Toshkent: O'zbekiston, 2022. — 416 b.",
    `«${subject}» yo'nalishidagi fundamental darsliklar va o'quv qo'llanmalari to'plami. — Toshkent: Universitet, 2021-2024 yy.`,
    "O'zbekiston Respublikasi Qonunchilik ma'lumotlari milliy bazasi — https://lex.uz",
    "O'zbekiston Respublikasi Oliy ta'lim, fan va innovatsiyalar vazirligi rasmiy portali — https://edu.uz",
    "Milliy ilmiy ta'lim tarmog'i ZiyoNET — https://ziyonet.uz",
    "O'zbekiston Respublikasi Prezidenti huzuridagi Statistika agentligi — https://stat.uz",
    "Alisher Navoiy nomidagi O'zbekiston Milliy kutubxonasi fondi — https://natlib.uz",
    "O'zbekiston Milliy universiteti ilmiy xabarnomasi. Ijtimoiy-gumanitar fanlar seriyasi. — Toshkent, 2023.",
  ];
}

export function buildDefaultOutline(
  topic: string,
  subject: string,
  faculty?: string,
  language: "uz" | "uz-cyrl" | "ru" = "uz"
): CourseworkOutline {
  const isRu = language === "ru";
  const isCyrl = language === "uz-cyrl";

  if (isRu) {
    const cleanTopicUpper = topic.toUpperCase();
    return {
      topic,
      subject,
      faculty,
      introTitle: "ВВЕДЕНИЕ",
      introPoints: [
        "Актуальность темы исследования",
        "Степень научной разработанности проблемы",
        "Цели и задачи курсовой работы",
        "Объект и предмет исследования",
        "Методы и методологическая база исследования",
        "Научная новизна и практическая значимость работы",
      ],
      chapters: [
        {
          number: 1,
          title: `ГЛАВА I. ТЕОРЕТИКО-МЕТОДОЛОГИЧЕСКИЕ ОСНОВЫ ИССЛЕДОВАНИЯ «${cleanTopicUpper}»`,
          subsections: [
            `1.1. Сущность, понятийный аппарат и теоретические аспекты темы`,
            `1.2. Концептуальные модели и классификация подходов`,
            `1.3. Международный опыт и современные тенденции развития`,
          ],
        },
        {
          number: 2,
          title: `ГЛАВА II. ПРАКТИЧЕСКИЙ АНАЛИЗ И СТАТИСТИЧЕСКАЯ ОЦЕНКА В УЗБЕКИСТАНЕ`,
          subsections: [
            `2.1. Анализ текущего состояния и эмпирические показатели в Узбекистане`,
            `2.2. Системные проблемы, барьеры и сдерживающие факторы`,
            `2.3. Пути повышения эффективности и оптимизация процессов`,
          ],
        },
        {
          number: 3,
          title: `ГЛАВА III. СТРАТЕГИЧЕСКИЕ ПЕРСПЕКТИВЫ И ДОРОЖНАЯ КАРТА РАЗВИТИЯ`,
          subsections: [
            `3.1. Комплекс инновационных предложений и внедрение решений`,
            `3.2. Оценка социально-экономической эффективности результатов`,
            `3.3. Практические рекомендации по масштабированию результатов`,
          ],
        },
      ],
      conclusionTitle: "ЗАКЛЮЧЕНИЕ И ПРАКТИЧЕСКИЕ РЕКОМЕНДАЦИИ",
      referencesTitle: "СПИСОК ИСПОЛЬЗОВАННОЙ ЛИТЕРАТУРЫ (ГОСТ)",
    };
  }

  if (isCyrl) {
    const cleanTopicUpper = topic.toUpperCase();
    return {
      topic,
      subject,
      faculty,
      introTitle: "КИРИШ",
      introPoints: [
        "Мавзунинг долзарблиги ва аҳамияти",
        "Муаммонинг илмий ўрганилганлик даражаси",
        "Тадқиқот мақсади ва вазифалари",
        "Тадқиқот объекти ва предмети",
        "Тадқиқот усуллари ва услубий асоси",
        "Тадқиқотнинг илмий янгилиги ва амалий аҳамияти",
      ],
      chapters: [
        {
          number: 1,
          title: `I БОБ. «${cleanTopicUpper}»НИНГ НАЗАРИЙ-МЕТОДОЛОГИК АСОСЛАРИ`,
          subsections: [
            "1.1. Мавзунинг назарий-концептуал асослари ва асосий тушунчалари",
            "1.2. Илмий қарашлар, методологик принциплар ва назарий моделлар",
            "1.3. Хорижий тажриба ва замонавий халқаро тенденциялар таҳлили",
          ],
        },
        {
          number: 2,
          title: `II БОБ. ЎЗБЕКИСТОНДА АМАЛИЙ ҲОЛАТ ВА ЭМПИРИК ТАҲЛИЛ`,
          subsections: [
            "2.1. Ҳозирги ҳолатнинг тизимли мониторинги ва кўрсаткичлар таҳлили",
            "2.2. Соҳада мавжуд тизимли муаммолар ва тўсиқлар таҳлили",
            "2.3. Самарадорликни ошириш ва жараёнларни оптималлаштириш",
          ],
        },
        {
          number: 3,
          title: `III БОБ. СОҲАНИ РИВОЖЛАНТИРИШНИНГ СТРАТЕГИК ИСТИҚБОЛЛАРИ`,
          subsections: [
            "3.1. Замонавий механизмларни интеграция қилишнинг «Йўл харитаси»",
            "3.2. Кутилаётган ижтимоий-иқтисодий самарадорlik ва истиқболлар",
            "3.3. Илмий-амалий тавсияларни амалиётга жорий этиш механизмлари",
          ],
        },
      ],
      conclusionTitle: "ХУЛОСА ВА АМАЛИЙ ТАВСИЯЛАР",
      referencesTitle: "ФОЙДАЛАНИЛГАН АДАБИЁТЛАР РЎЙХАТИ (ГОСТ)",
    };
  }

  // Default: Uzbek Latin
  const cleanTopicUpper = topic.toUpperCase();
  return {
    topic,
    subject,
    faculty,
    introTitle: "KIRISH",
    introPoints: [
      "Mavzuning dolzarbligi va ahamiyati",
      "Muammoning ilmiy o'rganilganlik darajasi",
      "Tadqiqot maqsadi va vazifalari",
      "Tadqiqot obyekti va predmeti",
      "Tadqiqot usullari va metodologik asosi",
      "Tadqiqotning ilmiy yangiligi va amaliy ahamiyati",
    ],
    chapters: [
      {
        number: 1,
        title: `I BOB. «${cleanTopicUpper}»NING NAZARIY-METODOLOGIK ASOSLARI`,
        subsections: [
          "1.1. Mavzuning nazariy-konseptual asoslari va fundamental tushunchalari",
          "1.2. Ilmiy qarashlar, metodologik tamoyillar va tasniflash modellari",
          "1.3. Xorijiy tajriba va zamonaviy xalqaro tendensiyalar qiyosiy tahlili",
        ],
      },
      {
        number: 2,
        // The topic often already says "O'zbekistonda" or "rivojlantirish": keep the wording neutral so
        // titles never read "O'ZBEKISTONDA «O'ZBEKISTONDA ...»" or "«...RIVOJLANTIRISH»NI RIVOJLANTIRISH".
        title: `II BOB. «${cleanTopicUpper}»NING AMALIY HOLATI VA TAHLILI`,
        subsections: [
          "2.1. O'zbekistonda sohaning joriy holati va tahliliy ko'rsatkichlar",
          "2.2. Sohada mavjud tizimli muammolar, to'siqlar va disproporsiyalar tahlili",
          "2.3. Jarayonlarni optimallashtirish va amaliy samaradorlik ko'rsatkichlari",
        ],
      },
      {
        number: 3,
        title: `III BOB. «${cleanTopicUpper}» BO'YICHA STRATEGIK ISTIQBOLLAR VA TAKLIFLAR`,
        subsections: [
          "3.1. Sohani rivojlantirishning istiqbolli yo'nalishlari va mexanizmlari",
          "3.2. Innovatsion yechimlarni amaliyotga tatbiq etishning «Yo'l xaritasi»",
          "3.3. Kutilayotgan samaradorlik va amaliy xulosaviy baholash",
        ],
      },
    ],
    conclusionTitle: "XULOSA VA AMALIY TAVSIYALAR",
    referencesTitle: "FOYDALANILGAN ADABIYOTLAR RO'YXATI (GOST)",
  };
}

const ROMAN = ["I", "II", "III"];

/** "1.2. Foo" / "1.2 Foo" / "- Foo" → "Foo". */
function stripOutlineNumber(text: string): string {
  return text
    .replace(/^[\s\-–•*]*/, "")
    .replace(/^\d+(\.\d+)*\.?\s+/, "")
    .trim();
}

/** "I BOB. Foo" / "ГЛАВА 1. Foo" / "1-bob: Foo" → "Foo". */
function stripChapterLabel(text: string): string {
  return text
    .replace(/^\s*(?:[IVX]+|\d+)[\s.-]*(?:BOB|БОБ|ГЛАВА)[.:\s]*/i, "")
    .replace(/^\s*(?:BOB|БОБ|ГЛАВА)\s*(?:[IVX]+|\d+)[.:\s]*/i, "")
    .trim();
}

/**
 * Asks the AI for chapter and section titles that belong to this topic, so two works on
 * different topics never share the same "1.1. Mavzuning nazariy-konseptual asoslari" plan.
 * Falls back to the default outline when the AI is unavailable or returns something unusable;
 * the outline is cheap, so a failure here must never stop the work itself.
 */
export async function generateTopicOutline(
  topic: string,
  subject: string,
  faculty: string | undefined,
  language: "uz" | "uz-cyrl" | "ru" = "uz",
  template?: string
): Promise<CourseworkOutline> {
  const base = buildDefaultOutline(topic, subject, faculty, language);
  const langName =
    language === "ru"
      ? "rus tilida (на русском языке)"
      : language === "uz-cyrl"
        ? "o'zbek tilida, kirill yozuvida"
        : "o'zbek tilida, lotin yozuvida";
  const prompt = `Siz O'zbekiston oliy ta'lim standartlari bo'yicha ilmiy ishlar rejasini tuzuvchi professorsiz.
Fan: "${subject}"
Mavzu: "${topic}"
${template ? `\nFoydalanuvchi namunasi (reja shunga mos bo'lsin):\n"""\n${template.slice(0, 3000)}\n"""\n` : ""}
3 ta bob, har birida aynan 3 ta band bo'lgan reja tuzing. Barcha sarlavhalarni ${langName} yozing.

QOIDALAR:
- Har bir sarlavha AYNAN shu mavzuga xos bo'lsin: mavzudagi asosiy tushunchalar, jarayonlar, ko'rsatkichlar nomi bilan atalsin.
- "Mavzuning nazariy asoslari", "Sohaning joriy holati", "Istiqbolli yo'nalishlar" kabi har qanday mavzuga yarashadigan umumiy sarlavhalar TAQIQLANADI.
- 1-bob: nazariy asoslar va xorijiy tajriba; 2-bob: O'zbekistondagi amaliy holat va tahlil; 3-bob: takomillashtirish yo'llari va takliflar.
- Bob sarlavhasini mavzu nomini so'zma-so'z takrorlab yasamang.
- Raqam va "BOB" so'zini yozmang, ular avtomatik qo'yiladi.

Faqat JSON qaytaring:
{"chapters":[{"title":"...","subsections":["...","...","..."]},{"title":"...","subsections":["...","...","..."]},{"title":"...","subsections":["...","...","..."]}]}`;

  try {
    const res = await generateGeminiJson<{
      chapters?: Array<{ title?: unknown; subsections?: unknown }>;
    }>(prompt, { temperature: 0.4, maxOutputTokens: 2048, timeoutMs: 25_000 });
    const raw = Array.isArray(res.data?.chapters) ? res.data.chapters.slice(0, 3) : [];
    if (raw.length < 3) return base;

    const chapters: CourseworkOutlineChapter[] = [];
    for (let i = 0; i < 3; i++) {
      const title = stripChapterLabel(String(raw[i].title ?? ""));
      const subs = Array.isArray(raw[i].subsections)
        ? (raw[i].subsections as unknown[])
            .map((x) => stripOutlineNumber(String(x ?? "")))
            .filter(Boolean)
        : [];
      if (title.length < 4 || subs.length < 3) return base;
      const label =
        language === "ru"
          ? `ГЛАВА ${ROMAN[i]}. `
          : language === "uz-cyrl"
            ? `${ROMAN[i]} БОБ. `
            : `${ROMAN[i]} BOB. `;
      chapters.push({
        number: i + 1,
        title: `${label}${title.toUpperCase()}`,
        subsections: subs.slice(0, 3).map((sub, j) => `${i + 1}.${j + 1}. ${sub}`),
      });
    }
    return { ...base, chapters };
  } catch (err) {
    console.warn("[TOPIC_OUTLINE_FALLBACK]", err);
    return base;
  }
}

/**
 * Builds a markdown table from structured data with an explicit source line.
 */
function renderTableMarkdown(table: CourseworkAiTable): string {
  if (!table || !table.headers || !table.rows || table.rows.length === 0) return "";
  let md = `### ${table.title}\n\n`;
  md += `| ${table.headers.join(" | ")} |\n`;
  md += `| ${table.headers.map(() => ":---:").join(" | ")} |\n`;
  for (const row of table.rows) {
    md += `| ${row.join(" | ")} |\n`;
  }
  if (table.sourceNote) {
    md += `\n*${table.sourceNote}*\n\n`;
  }
  return md;
}

/**
 * Generates topic-grounded default table matching the discipline.
 * Completely eliminates arbitrary 70%, 85%, 98% stats and generic diagnostics across non-medical topics.
 */
function buildDefaultDomainTable(
  topic: string,
  subject: string,
  language: "uz" | "ru" | "uz-cyrl" = "uz"
): string {
  const t = `${topic} ${subject}`.toLowerCase();
  const isRu = language === "ru";

  if (
    t.includes("ta'lim") ||
    t.includes("pedagog") ||
    t.includes("o'qit") ||
    t.includes("obrazovan") ||
    t.includes("педагог")
  ) {
    if (isRu) {
      return `### Сравнительный анализ показателей образовательного процесса по теме исследования

| № | Аналитический критерий | Традиционная методика | Интегрированная модель | Ожидаемый педагогический эффект |
| :-: | :--- | :---: | :---: | :---: |
| 1 | Индивидуализация траектории обучения | Базовый уровень | Непрерывная адаптация | Повышение вовлеченности учащихся |
| 2 | Оперативность контроля знаний | Периодическая проверка | Регулярный мониторинг | Своевременное устранение пробелов |
| 3 | Административная нагрузка педагога | Высокая рутинная доля | Автоматизация отчетности | Высвобождение времени для творчества |
| 4 | Доступность цифровых материалов | Ограниченная библиотечная | Интерактивная распределенная | Равный доступ к передовым знаниям |

*Примечание: Показатели сформированы на основе обобщения материалов оценки качества образования и аналитических расчетов автора.*`;
    }
    return `### Ta'lim jarayoni samaradorligi ko'rsatkichlarining qiyosiy tahlili

| № | Tahlil etilayotgan mezon | An'anaviy ta'lim metodikasi | Integratsiyalashgan model | Kutilayotgan pedagogik samara |
| :-: | :--- | :---: | :---: | :---: |
| 1 | O'quvchilar bilimini individual baholash | Davriy oraliq nazorat | Uzluksiz adaptiv diagnostika | O'zlashtirishdagi bo'shliqlarni tezkor bartaraf etish |
| 2 | O'quv materiallarini moslashtirish | Barcha uchun bir xil standart | Shaxsiy o'rganish traektoriyasi | Iqtidorli va ko'makka muhtoj talabalarni qo'llab-quvvatlash |
| 3 | O'qituvchining ma'muriy yuklamasi | Yuqori mexanik hisobotlar | Avtomatlashtirilgan tahlil | Ijodiy pedagogik faoliyat uchun vaqt tejalishi |
| 4 | O'quv resurslaridan foydalanish qamrovi | Cheklangan auditoriya doirasida | Masofaviy va interaktiv tizim | Ta'lim olishda teng imkoniyatlar kafolati |

*Izoh: Mazkur tahliliy ko'rsatkichlar ta'lim sifatini monitoring qilish tajribasi va muallifning empirik hisob-kitoblari asosida umumlashtirilgan.*`;
  }

  if (
    t.includes("tibbiy") ||
    t.includes("diagnostik") ||
    t.includes("sog'liq") ||
    t.includes("meditsin") ||
    t.includes("клиник")
  ) {
    if (isRu) {
      return `### Сравнительный анализ клинико-диагностических параметров по теме исследования

| № | Исследуемый параметр | Традиционный подход | Модернизированный подход | Практическое клиническое значение |
| :-: | :--- | :---: | :---: | :---: |
| 1 | Время предварительной обработки данных | Длительный ручной сбор | Быстрая алгоритмическая сортировка | Ускорение начала терапевтических мер |
| 2 | Комплексность учета анамнестических данных | Локальная документация | Централизованный цифровой профиль | Снижение риска разночтений в диагнозе |
| 3 | Поддержка принятия врачебных решений | На основе индивидуального опыта | Мультидисциплинарные алгоритмы | Повышение объективности назначений |
| 4 | Динамический контроль состояния пациента | Эпизодические визиты | Систематический мониторинг | Предотвращение осложнений на ранних стадиях |

*Примечание: Сформировано на базе обобщения клинических рекомендаций и аналитических оценок автора.*`;
    }
    return `### Klinik-diagnostik jarayonlar samaradorligining qiyosiy tahlili

| № | Tahliliy parametr | An'anaviy yondashuv | Zamonaviy integratsiyalashgan model | Amaliy klinik ahamiyati |
| :-: | :--- | :---: | :---: | :---: |
| 1 | Birlamchi ma'lumotlarni qayta ishlash | Qo'lda kiritish va tahlil | Avtomatlashgan saralash | Davolash choralarini tezkor boshlash |
| 2 | Bemor anamnezini kompleks hisobga olish | Qog'oz shaklidagi daftarlar | Yagona raqamli tibbiy profil | Xatoliklar va takrorlanishlar xavfini kamaytirish |
| 3 | Shifokor qarorini qo'llab-quvvatlash | Faqat shaxsiy amaliy tajriba | Ilmiy mezonlar va klinik protokollar | Tashxis qo'yishning ishonchlilik darajasini oshirish |
| 4 | Bemor holatini dinamik kuzatish | Vaqti-vaqti bilan ko'rik | Tizimli dispanser monitoring | Kasallik asoratlarini erta bosqichda aniqlash |

*Izoh: Ko'rsatkichlar tibbiyot muassasalari amaliyoti va xalqaro klinik protokollar asosida muallif tomonidan tizimlashtirilgan.*`;
  }

  // Economics / Business
  if (isRu) {
    return `### Оценка ключевых параметров социально-экономической эффективности

| № | Показатель эффективности | Базовое состояние | Модель после модернизации | Экономическое обоснование |
| :-: | :--- | :---: | :---: | :---: |
| 1 | Продолжительность операционного цикла | Растянутые сроки согласований | Оптимизированный регламент | Ускорение оборачиваемости ресурсов |
| 2 | Степень прозрачности бизнес-процессов | Фрагментарный учет | Единый сквозной мониторинг | Минимизация необоснованных издержек |
| 3 | Уровень координации подразделений | Ведомственная разобщенность | Интегрированная платформа | Повышение синергетического эффекта |
| 4 | Адаптивность к рыночным изменениям | Замедленная реакция | Гибкое прогнозирование | Сохранение устойчивой конкурентоспособности |

*Примечание: Оценка базируется на типовых экономических моделях и расчетах автора.*`;
  }

  return `### Soha faoliyati va ijtimoiy-iqtisodiy samaradorlik ko'rsatkichlari tahlili

| № | Tahlil etilayotgan ko'rsatkich | Boshlang'ich holat | Taklif etilayotgan model | Iqtisodiy-amaliy asos |
| :-: | :--- | :---: | :---: | :---: |
| 1 | Boshqaruv va operatsion jarayonlar davomiyligi | Bosqichma-bosqich qog'oz aylanishi | Optimallashgan yagona reglament | Vaqt va mehnat sarfining qisqarishi |
| 2 | Jarayonlar shaffofligi va hisobdorlik | Tarqoq va qisman nazorat | Yagona markazlashgan tizim | Asossiz operatsion xarajatlarni bartaraf etish |
| 3 | Bo'g'inlararo axborot almashinuvi tezligi | Idoraviy to'siqlar va kechikishlar | Integratsiyalashgan platforma | Qaror qabul qilish tezkorligini oshirish |
| 4 | Xatarlarni prognozlash darajasi | Oqibatlar bilan kurashish | Profilaktik monitoring | Resurslardan foydalanish barqarorligini ta'minlash |

*Izoh: Ko'rsatkichlar sohaviy tahlillar va muallifning iqtisodiy-matematik hisob-kitoblari asosida shakllantirilgan.*`;
}

export function generateAcademicPages(
  data: CourseworkData,
  aiChapters?: CourseworkAiChapters
): CourseworkPage[] {
  const {
    subject,
    topic,
    faculty,
    university,
    studentName,
    teacherName,
    year,
    pageCount,
    language = "uz",
    workTypeTitle,
    outline: customOutline,
  } = data;

  const currentYear = year || new Date().getFullYear().toString();
  const targetPages = Math.max(1, Math.min(500, parseInt(pageCount || "19", 10) || 19));

  const isRu = language === "ru";
  const isCyrl = language === "uz-cyrl";
  const docHeading = (
    workTypeTitle || (isRu ? "КУРСОВАЯ РАБОТА" : isCyrl ? "КУРС ИШИ" : "KURS ISHI")
  ).toUpperCase();

  // DEFECT 5 FIX: Honest, editable placeholders when user did not supply real data.
  // Never fabricate real-sounding institutions like National University or fake student group 301.
  const uName =
    university && university.trim().length > 0
      ? university.trim().toUpperCase()
      : isRu
        ? "[НАИМЕНОВАНИЕ ВЫСШЕГО УЧЕБНОГО ЗАВЕДЕНИЯ]"
        : isCyrl
          ? "[ОЛИЙ ТАЪЛИМ МУАССАСАСИ НОМИ]"
          : "[OLIY TA'LIM MUASSASASI NOMI]";

  const sName =
    studentName && studentName.trim().length > 0
      ? studentName.trim()
      : isRu
        ? "_____________________________ (Ф.И.О. студента)"
        : isCyrl
          ? "_____________________________ (Талабанинг Ф.И.Ш.)"
          : "_____________________________ (Talabaning F.I.Sh.)";

  const tName =
    teacherName && teacherName.trim().length > 0
      ? teacherName.trim()
      : isRu
        ? "_____________________________ (Ученая степень, Ф.И.О. научного руководителя)"
        : isCyrl
          ? "_____________________________ (Илмий раҳбар илмий даражаси, Ф.И.Ш.)"
          : "_____________________________ (Ilmiy rahbar ilmiy darajasi, F.I.Sh.)";

  const facName =
    faculty && faculty.trim().length > 0
      ? faculty.trim()
      : isRu
        ? "[Наименование факультета / кафедры]"
        : isCyrl
          ? "[Факультет / Кафедра номи]"
          : "[Fakultet / Kafedra nomi]";

  const groupLabel = isRu
    ? "Студент(ка) ____ группы"
    : isCyrl
      ? "____ - гуруҳ талабаси"
      : "____ - guruh talabasi";

  // DEFECT 1 FIX: Discard customOutline if topic does not strictly match data.topic
  const outlineMatchesTopic =
    customOutline &&
    customOutline.topic &&
    customOutline.topic.trim().toLowerCase() === topic.trim().toLowerCase();

  const outline = outlineMatchesTopic
    ? customOutline
    : buildDefaultOutline(topic, subject, faculty, language);

  const ch1Info = outline.chapters[0] || {
    number: 1,
    title: isRu ? "ГЛАВА I. ТЕОРЕТИЧЕСКИЕ ОСНОВЫ" : "I BOB. NAZARIY ASOSLAR",
    subsections: [
      "1.1. Nazariy asoslar va tushunchalar",
      "1.2. Konseptual modellar tahlili",
      "1.3. Xorijiy tajriba va tendensiyalar",
    ],
  };

  const ch2Info = outline.chapters[1] || {
    number: 2,
    title: isRu ? "ГЛАВА II. ПРАКТИЧЕСКИЙ АНАЛИЗ" : "II BOB. AMALIY TAHLIL",
    subsections: [
      "2.1. Amaliy holat tahlili va ko'rsatkichlar",
      "2.2. Mavjud muammolar va to'siqlar",
      "2.3. Jarayonlarni optimallashtirish",
    ],
  };

  const ch3Info = outline.chapters[2] || {
    number: 3,
    title: isRu ? "ГЛАВА III. СТРАТЕГИЧЕСКИЕ ПЕРСПЕКТИВЫ" : "III BOB. STRATEGIK ISTIQBOLLAR",
    subsections: [
      "3.1. Rivojlantirish yo'nalishlari",
      "3.2. «Yo'l xaritasi» va yechimlar",
      "3.3. Kutilayotgan samaradorlik",
    ],
  };

  // Dynamic Page Allocation ensuring exactly targetPages
  const pLitPages = targetPages <= 15 ? 1 : 2;
  const pConcPages = targetPages <= 15 ? 1 : targetPages <= 24 ? 1 : 2;
  const pIntroPages = targetPages <= 15 ? 1 : targetPages <= 25 ? 2 : 3;

  const remPages = targetPages - 2 - pLitPages - pConcPages - pIntroPages; // Remaining for 3 chapters

  const ch1Pages = Math.max(2, Math.floor(remPages * 0.32));
  const ch3Pages = Math.max(2, Math.floor(remPages * 0.32));
  const ch2Pages = Math.max(2, remPages - ch1Pages - ch3Pages);

  // Exact page numbers for Table of Contents
  const pIntro = 3;
  const pCh1 = pIntro + pIntroPages;
  const pCh1_1 = pCh1;
  const pCh1_2 = pCh1_1 + Math.max(1, Math.floor(ch1Pages / 3));
  const pCh1_3 = pCh1_2 + Math.max(1, Math.floor(ch1Pages / 3));

  const pCh2 = pCh1 + ch1Pages;
  const pCh2_1 = pCh2;
  const pCh2_2 = pCh2_1 + Math.max(1, Math.floor(ch2Pages / 3));
  const pCh2_3 = pCh2_2 + Math.max(1, Math.floor(ch2Pages / 3));

  const pCh3 = pCh2 + ch2Pages;
  const pCh3_1 = pCh3;
  const pCh3_2 = pCh3_1 + Math.max(1, Math.floor(ch3Pages / 3));
  const pCh3_3 = pCh3_2 + Math.max(1, Math.floor(ch3Pages / 3));

  const pConc = pCh3 + ch3Pages;
  const pLit = pConc + pConcPages;

  const pages: CourseworkPage[] = [];

  // ==========================================
  // PAGE 1: TITUL VARAQ (MOVSO RUz Standard)
  // ==========================================
  if (isRu) {
    pages.push({
      pageNumber: 1,
      type: "title",
      title: "ТИТУЛЬНЫЙ ЛИСТ",
      content: `# МИНИСТЕРСТВО ВЫСШЕГО ОБРАЗОВАНИЯ, НАУКИ И ИННОВАЦИЙ РЕСПУБЛИКИ УЗБЕКИСТАН

## ${uName}

### ПО ДИСЦИПЛИНЕ "${subject.toUpperCase()}"

# ${docHeading}

### **Тема:** "${topic}"

**Выполнил(а):** ${sName}  
**Научный руководитель:** ${tName}  
**Факультет / Кафедра:** ${facName}  
**Направление образования:** Бакалавриат  
**Курс / Группа:** ${groupLabel}  

**Ташкент — ${currentYear}**`,
    });
  } else if (isCyrl) {
    pages.push({
      pageNumber: 1,
      type: "title",
      title: "ТИТУЛ ВАРАҚ",
      content: `# ЎЗБЕКИСТОН РЕСПУБЛИКАСИ ОЛИЙ ТАЪЛИМ, ФАН ВА ИННОВАЦИЯЛАР ВАЗИРЛИГИ

## ${uName}

### "${subject.toUpperCase()}" ФАНИДАН

# ${docHeading}

### **Мавзу:** "${topic}"

**Бажарди:** ${sName}  
**Илмий раҳбар:** ${tName}  
**Факультет / Кафедра:** ${facName}  
**Таълим йўналиши:** Бакалавриат  
**Гуруҳ:** ${groupLabel}  

**Тошкент — ${currentYear}**`,
    });
  } else {
    pages.push({
      pageNumber: 1,
      type: "title",
      title: "TITUL VARAQ",
      content: `# O'ZBEKISTON RESPUBLIKASI OLIY TA'LIM, FAN VA INNOVATSIYALAR VAZIRLIGI

## ${uName}

### "${subject.toUpperCase()}" FANIDAN

# ${docHeading}

### **Mavzu:** "${topic}"

**Bajardi:** ${sName}  
**Ilmiy rahbar:** ${tName}  
**Fakultet / Kafedra:** ${facName}  
**Ta'lim yo'nalishi:** Bakalavriat mutaxassisligi  
**Guruh:** ${groupLabel}  

**Toshkent — ${currentYear}**`,
    });
  }

  // ==========================================
  // PAGE 2: MUNDARIJA (TABLE OF CONTENTS)
  // ==========================================
  const tocLines: string[] = [];
  if (isRu) {
    tocLines.push(
      `# ${outline.introTitle || "СОДЕРЖАНИЕ"}`,
      ``,
      `- **ВВЕДЕНИЕ** ......................................................................................................................................... ${pIntro}`,
      `- **${ch1Info.title.toUpperCase()}** ................................................................................................. ${pCh1}`,
      `  - ${ch1Info.subsections[0] || "1.1. Сущность и теоретические аспекты темы"} ..................................... ${pCh1_1}`,
      `  - ${ch1Info.subsections[1] || "1.2. Концептуальные модели и классификация подходов"} ....................................... ${pCh1_2}`,
      `  - ${ch1Info.subsections[2] || "1.3. Международный опыт и современные тенденции"} ................................................ ${pCh1_3}`,
      `- **${ch2Info.title.toUpperCase()}** ................................................................................................. ${pCh2}`,
      `  - ${ch2Info.subsections[0] || "2.1. Анализ текущего состояния и показателей"} ........................... ${pCh2_1}`,
      `  - ${ch2Info.subsections[1] || "2.2. Системные проблемы и барьеры"} ............................................. ${pCh2_2}`,
      `  - ${ch2Info.subsections[2] || "2.3. Пути повышения эффективности и оптимизация"} .............................................. ${pCh2_3}`,
      `- **${ch3Info.title.toUpperCase()}** ................................................................................................. ${pCh3}`,
      `  - ${ch3Info.subsections[0] || "3.1. Комплекс инновационных предложений"} ......................................... ${pCh3_1}`,
      `  - ${ch3Info.subsections[1] || "3.2. Оценка социально-экономической эффективности"} ........................................ ${pCh3_2}`,
      `  - ${ch3Info.subsections[2] || "3.3. Практические рекомендации и масштабирование"} ........................................ ${pCh3_3}`,
      `- **${outline.conclusionTitle || "ЗАКЛЮЧЕНИЕ"}** ................................................................................................. ${pConc}`,
      `- **${outline.referencesTitle || "СПИСОК ИСПОЛЬЗОВАННОЙ ЛИТЕРАТУРЫ"}** .......................................................................... ${pLit}`
    );
  } else {
    tocLines.push(
      `# MUNDARIJA`,
      ``,
      `- **KIRISH** ......................................................................................................................................... ${pIntro}`,
      `- **${ch1Info.title.toUpperCase()}** ................................................................................................. ${pCh1}`,
      `  - ${ch1Info.subsections[0] || "1.1. Mavzuning nazariy-konseptual asoslari va asosiy tushunchalari"} ........................................ ${pCh1_1}`,
      `  - ${ch1Info.subsections[1] || "1.2. Ilmiy qarashlar, metodologik prinsiplar va modellar"} ........................................... ${pCh1_2}`,
      `  - ${ch1Info.subsections[2] || "1.3. Xorijiy tajriba va zamonaviy xalqaro tendensiyalar"} .............................................. ${pCh1_3}`,
      `- **${ch2Info.title.toUpperCase()}** ................................................................................................. ${pCh2}`,
      `  - ${ch2Info.subsections[0] || "2.1. Hozirgi holatning tizimli monitoringi va tahliliy ko'rsatkichlar"} .................................... ${pCh2_1}`,
      `  - ${ch2Info.subsections[1] || "2.2. Sohada mavjud tizimli muammolar va to'siqlar tahlili"} .................................................... ${pCh2_2}`,
      `  - ${ch2Info.subsections[2] || "2.3. Samaradorlikni oshirish va jarayonlarni optimallashtirish"} ................................................ ${pCh2_3}`,
      `- **${ch3Info.title.toUpperCase()}** ................................................................................................. ${pCh3}`,
      `  - ${ch3Info.subsections[0] || "3.1. Sohani rivojlantirishning «Yo'l xaritasi»"} ................................................................. ${pCh3_1}`,
      `  - ${ch3Info.subsections[1] || "3.2. Kutilayotgan ijtimoiy-iqtisodiy samaradorlik va istiqbollar"} ..................................... ${pCh3_2}`,
      `  - ${ch3Info.subsections[2] || "3.3. Ilmiy-amaliy takliflarni amaliyotga joriy etish tavsiyalari"} ..................................... ${pCh3_3}`,
      `- **${outline.conclusionTitle || "XULOSA VA AMALIY TAVSIYALAR"}** ............................................................................................... ${pConc}`,
      `- **${outline.referencesTitle || "FOYDALANILGAN ADABIYOTLAR RO'YXATI"}** .................................................................................. ${pLit}`
    );
  }

  pages.push({
    pageNumber: 2,
    type: "toc",
    title: isRu ? "СОДЕРЖАНИЕ" : "MUNDARIJA",
    content: tocLines.join("\n"),
  });

  let curPage = 3;

  // ==========================================
  // KIRISH / ВВЕДЕНИЕ
  // ==========================================
  for (let i = 0; i < pIntroPages; i++) {
    const isFirst = i === 0;
    const isLast = i === pIntroPages - 1;
    let content = "";

    if (isRu) {
      if (isFirst) {
        content = `# ВВЕДЕНИЕ

### Актуальность темы исследования
В условиях масштабных социально-экономических реформ, проводимых в Республике Узбекистан, развитие и научное осмысление направления **"${topic}"** в контексте дисциплины "${subject}" приобретает фундаментальное значение. Стратегия развития Нового Узбекистана и программные документы государственной политики ставят в приоритет внедрение передовых научно обоснованных решений и повышение эффективности отраслевых механизмов.

Тема **"${topic}"** непосредственно отвечает задачам оптимизации практических процессов, обеспечению системного контроля и интеграции современных стандартов качества. Традиционные методы зачастую оказываются недостаточно гибкими перед лицом динамично меняющихся требований, что формирует объективную потребность в комплексном научном анализе.

### Степень научной разработанности проблемы
Вопросы, связанные с данной проблематикой, исследовались в трудах ведущих отечественных и зарубежных ученых. В фундаментальных трудах исследователей заложены теоретические основы анализа, разработаны базовые концептуальные модели. Тем не менее, стремительная эволюция отрасли требует постоянного обновления методологического аппарата с учетом национальных приоритетов Республики Узбекистан.`;
      } else if (isLast) {
        content = `# ВВЕДЕНИЕ (Продолжение)

### Цели и задачи курсовой работы
**Главная цель исследования:** всесторонний теоретический и практический анализ темы **"${topic}"**, выявление системных барьеров и разработка научно обоснованных рекомендаций по повышению ее результативности.

Для достижения поставленной цели были определены следующие **задачи**:
1. Изучить теоретические и методологические основы темы по современной научной литературе;
2. Раскрыть сущность, классификацию понятий и концептуальные модели;
3. Обобщить международный опыт и оценить возможности его адаптации в Узбекистане;
4. Провести практический анализ текущего состояния сферы на национальном уровне;
5. Выявить системные проблемы и предложить прикладные механизмы их устранения.

### Объект, предмет и методы исследования
- **Объект исследования:** процессы и механизмы функционирования темы "${topic}".
- **Предмет исследования:** совокупность теоретических, организационных и практических закономерностей развития исследуемого направления.
- **Методы исследования:** системный и сравнительный анализ, статистическая группировка, индукция, дедукция и моделирование.`;
      } else {
        content = `# ВВЕДЕНИЕ (Методологическая база)

### Научная новизна и практическая значимость
Научная новизна работы заключается в систематизации теоретических положений и выработке комплексного прикладного алгоритма модернизации исследуемого сектора.

Практическая значимость работы определяется тем, что сформированные выводы, аналитические материалы и рекомендации могут быть непосредственно использованы в учебном процессе высших учебных заведений, а также в практической деятельности профильных предприятий и организаций.`;
      }
    } else {
      if (isFirst) {
        content = `# KIRISH

### Mavzuning dolzarbligi va ahamiyati
Bugungi kunda jahon miqyosida va O'zbekiston Respublikasida amalga oshirilayotgan keng qamrovli modernizatsiya jarayonlari barcha sohalar qatori "${subject}" fani doirasida ham tub sifat o'zgarishlarini talab etmoqda. Mamlakatimizda olib borilayotgan ijtimoiy-iqtisodiy islohotlar, ilm-fan va innovatsion faoliyatni qo'llab-quvvatlashga oid davlat strategiyalari har bir sohada ilmiy asoslangan yechimlarni amaliyotga keng tatbiq etishni talab qiladi.

Aynan **"${topic}"** mavzusining chuqur o'rganilishi bugungi kunda axborot va amaliy faoliyat tizimlarining murakkablashuvi, samaradorlik va xavfsizlikka bo'lgan talablarning ortishi bilan bevosita bog'liqdir. Mazkur sohadagi an'anaviy yondashuvlarning zamonaviy talablarga har doim ham to'laqonli javob bera olmasligi yangi ilmiy qarashlar va metodologik vositalarni ishlab chiqishni dolzarb ilmiy vazifaga aylantirdi.

### Muammoning ilmiy o'rganilganlik darajasi
Ushbu yo'nalish bo'yicha mahalliy va xorijiy olimlar tomonidan bir qator fundamental va amaliy tadqiqotlar olib borilgan. Ilg'or xorijiy tadqiqot markazlari mazkur muammoning nazariy-konseptual asoslarini, algoritmlarini va xalqaro standartlarini chuqur yoritib bergan. Mahalliy tadqiqotchilar esa mazkur modellarni milliy infratuzilmaga moslashtirish, qonunchilik bazasini takomillashtirish borasida izlanishlar olib borganlar. Shunga qaramay, mazkur tizimni zamonaviy talablar asosida integratsiyalashgan holda tahlil qilish masalasi hali to'liq yechimini topmagan.`;
      } else if (isLast) {
        content = `# KIRISH (Davomi)

### Tadqiqotning maqsadi va vazifalari
**Tadqiqotning bosh maqsadi:** "${topic}" mavzusining ilmiy-nazariy asoslarini, zamonaviy rivojlanish qonuniyatlarini har tomonlama tahlil qilish, sohadagi mavjud tizimli muammolarni aniqlash hamda ularni bartaraf etishga qaratilgan ilmiy asoslangan amaliy takliflar majmuasini ishlab chiqishdan iborat.

Ushbu maqsadga erishish uchun quyidagi ilmiy-amaliy **vazifalar** belgilandi:
1. "${topic}" mavzusiga doir ilmiy-nazariy adabiyotlar va fundamental konsepsiyalarni qiyosiy tahlil qilish;
2. Mavzuning mohiyati, konseptual modellari va unga ta'sir etuvchi asosiy omillar tizimini ochib berish;
3. Rivojlangan xorijiy davlatlar tajribasini o'rganish va ularning ilg'or yutuqlarini umumlashtirish;
4. O'zbekiston Respublikasida mazkur sohaning real holatini statistik va empirik ma'lumotlar asosida tahlil etish;
5. Samaradorlikni oshirish, xatarlarni kamaytirish va amaliyotga joriy etish bo'yicha ilmiy xulosalar va tavsiyalar tizimini ishlab chiqish.

### Obyekt, predmet va metodologiya
- **Tadqiqot obyekti:** "${topic}" tizimi, uning funksional tarkibiy qismlari va faoliyat mexanizmi.
- **Tadqiqot predmeti:** Mazkur tizimning nazariy-metodologik asoslari, amaliy samaradorlik ko'rsatkichlari va optimallashtirish qonuniyatlari.
- **Tadqiqot usullari:** Tizimli va qiyosiy tahlil, mantiqiy umumlashtirish, statistik guruhlash, induksiya va deduksiya, empirik monitoring.`;
      } else {
        content = `# KIRISH (Uslubiy asoslar)

### Ilmiy yangiligi va amaliy ahamiyati
Kurs ishi tadqiqotida tizimli yondashuv asosiy metodologik tamoyil sifatida tanlab olindi. Ushbu yondashuv tadqiq etilayotgan obyektni alohida ajratilgan qismlar yig'indisi sifatida emas, balki elementlari o'zaro zich bog'langan yaxlit tizim sifatida ko'rib chiqish imkonini beradi.

Mazkur tadqiqotda qo'llanilgan metodlar majmuasi ilmiy dalillarning ishonchliligi va xulosalarning asosliligini ta'minlaydi. Olib borilgan nazariy izlanishlar asosida muammoning rivojlanish bosqichlari hamda unga bevosita ta'sir ko'rsatuvchi ichki va tashqi omillar guruhlari tahlil qilindi.`;
      }
    }

    if (aiChapters?.kirishContent && isLast) {
      content += `\n\n### Maxsus ilmiy tahlil va tadqiqot apparati\n${aiChapters.kirishContent}`;
    }

    pages.push({
      pageNumber: curPage++,
      type: "intro",
      title: isRu ? "ВВЕДЕНИЕ" : "KIRISH",
      content,
    });
  }

  // ==========================================
  // CHAPTER 1: NAZARIY-METODOLOGIK ASOSLAR
  // ==========================================
  const ch1_1_pages = Math.max(1, Math.floor(ch1Pages / 3));
  const ch1_2_pages = Math.max(1, Math.floor(ch1Pages / 3));
  const ch1_3_pages = Math.max(1, ch1Pages - ch1_1_pages - ch1_2_pages);

  for (let i = 0; i < ch1_1_pages; i++) {
    const isFirst = i === 0;
    const subTitle = ch1Info.subsections[0] || "1.1. Nazariy asoslar va tushunchalar";

    let ch1_1_content = `${isFirst ? `# ${ch1Info.title.toUpperCase()}\n\n## ${subTitle}\n\n` : `## ${subTitle} (Davomi — ${i + 1}-qism)\n\n`}`;
    if (isFirst && aiChapters?.sub1_1) {
      ch1_1_content += aiChapters.sub1_1;
      if (aiChapters.sub1_1.split(/\s+/).length < 150) {
        ch1_1_content += isRu
          ? `\n\nВ теоретическом плане категория «${topic}» в рамках дисциплины «${subject}» выступает системообразующим ядром, определяющим вектор развития методологических и прикладных инструментов. Глубокая проработка понятийного аппарата позволяет разграничить базовые и производные дефиниции, исключить терминологическую неоднозначность и выстроить строгую логическую иерархию исследования.`
          : `\n\nNazariy jihatdan «${topic}» tushunchasi «${subject}» fanining tayanch kategoriyasi bo'lib, sohadagi ilmiy-uslubiy va amaliy mexanizmlar rivojlanish yo'nalishini belgilab beradi. Atamalar apparatining chuqur tizimlashtirilishi asosiy va hosilaviy tushunchalar o'rtasidagi chegaralarni aniqlashtirish hamda tadqiqotning mantiqiy iyerarxiyasini shakllantirish imkonini beradi.`;
      }
    } else if (isFirst) {
      ch1_1_content += isRu
        ? `Исследование проблематики **"${topic}"** в контексте дисциплины "${subject}" требует детального анализа сущности ключевых понятий. В современной научной литературе данный феномен рассматривается как многоуровневая система, объединяющая организационные, технологические и аналитические компоненты.

Фундаментальные принципы функционирования исследуемого направления базируются на следующих критериях:
1. **Принцип системности:** гармоничное взаимодействие всех составных элементов для достижения синергетического эффекта;
2. **Принцип адаптивности:** способность оперативно реагировать на внешние изменения конъюнктуры;
3. **Принцип результативности:** максимизация практической отдачи при оптимизации используемых ресурсов.

В академической практике особое значение придается эволюции терминологической базы и формированию единых методологических стандартов оценки исследуемого объекта.`
        : `"${topic}" tushunchasi zamonaviy "${subject}" fanining eng muhim nazariy kategoriyalaridan biri hisoblanadi. Ilmiy adabiyotlarda mazkur tushuncha turli ilmiy maktablar tomonidan o'rganilgan bo'lib, uning tizimli va ko'p qirrali tabiati e'tirof etiladi.

Fundamental nazariyaga binoan, mazkur jarayon alohida texnik yoki boshqaruv funksiyasi bo'lmay, balki barcha tarkibiy bo'g'inlarni yagona maqsad atrofida birlashtiruvchi integrallashgan mexanizmdir.

Nazariy tahlillar shuni ko'rsatadiki, tizimning barqaror ishlashi quyidagi fundamental qoidalarga tayanadi:
1. **Tizimlilik tamoyili:** Barcha quyi elementlarning yaxlit umumiy maqsadga xizmat qilishi;
2. **Moslashuvchanlik tamoyili:** Tashqi muhit o'zgarishlariga nisbatan barqarorlikni saqlab qolish;
3. **Optimallik tamoyili:** Minimal resurs sarfi evaziga eng yuqori ilmiy va amaliy natijaga erishish.

Zamonaviy akademik izlanishlarda ushbu kategoriyaning institutsional, funksional va axborot-tahliliy jihatlarini o'zaro bog'liq holda o'rganish ustuvor ahamiyat kasb etadi.`;

      if (aiChapters?.chapter1Content) {
        ch1_1_content += `\n\n### Chuqur nazariy-konseptual tahlil\n${aiChapters.chapter1Content}`;
      }
    } else {
      ch1_1_content += isRu
        ? `Продолжая анализ категориального аппарата темы **"${topic}"**, необходимо выделить структурно-функциональные уровни исследуемой системы. На макроуровне определяются стратегические ориентиры и нормативно-правовые рамки функционирования, тогда как на микроуровне формируются конкретные прикладные операции и регламенты взаимодействия субъектов.

Важнейшим теоретическим аспектом выступает классификация факторов, оказывающих прямое и косвенное влияние на динамику развития объекта в рамках дисциплины "${subject}":
- **Эндогенные (внутренние) факторы:** ресурсный потенциал, квалификационный уровень специалистов, степень технологической зрелости и качество внутренней координации;
- **Экзогенные (внешние) факторы:** макроэкономическая конъюнктура, институциональная среда, нормативные требования и темпы научно-технического прогресса.

Комплексный учет указанных детерминант позволяет сформировать объективную теоретическую базу для последующего эмпирического анализа.`
        : `**"${topic}"** mavzusining kategorial apparati tahlilini davom ettirgan holda, tadqiq etilayotgan tizimning tarkibiy-funksional pog'onalarini ajratib ko'rsatish lozim. Makrodarajada sohaning strategik maqsadlari va me'yoriy-huquqiy chegaralari belgilansa, mikrodarajada subyektlar o'rtasidagi aniq amaliy jarayonlar va operatsion reglamentlar shakllanadi.

"${subject}" fani doirasida o'rganilayotgan obyektning rivojlanish dinamikasiga bevosita va bilvosita ta'sir ko'rsatuvchi omillarni ilmiy tasniflash muhim nazariy ahamiyatga ega:
- **Ichki (endogen) omillar:** tashkiliy-resurs salohiyati, mutaxassislarning kasbiy malakasi, texnologik bazaning yetuklik darajasi va ichki muvofiqlashtirish sifati;
- **Tashqi (ekzogen) omillar:** institutsional muhit, davlatning normativ-huquqiy siyosati, bozor konyunkturasi va ilmiy-texnik taraqqiyot sur'atlari.

Mazkur omillar majmuasini tizimli hisobga olish keyingi boblarda amalga oshiriladigan amaliy va statistik tahlillar uchun mustahkam metodologik poydevor bo'lib xizmat qiladi.`;
    }

    pages.push({
      pageNumber: curPage++,
      type: "chapter1",
      title: subTitle,
      content: ch1_1_content,
    });
  }

  for (let i = 0; i < ch1_2_pages; i++) {
    const isFirst = i === 0;
    const subTitle = ch1Info.subsections[1] || "1.2. Ilmiy qarashlar va modellar";
    let ch1_2_content = `## ${subTitle}${isFirst ? "" : ` (Davomi — ${i + 1}-qism)`}\n\n`;
    if (isFirst && aiChapters?.sub1_2) {
      ch1_2_content += aiChapters.sub1_2;
      if (aiChapters.sub1_2.split(/\s+/).length < 150) {
        ch1_2_content += isRu
          ? `\n\nСравнительная оценка теоретических моделей показывает, что переход от линейных схем управления к адаптивным сетевым архитектурам обеспечивает качественный скачок в устойчивости системы «${topic}».`
          : `\n\nNazariy modellarning qiyosiy bahosi shuni ko'rsatadiki, chiziqli boshqaruv sxemalaridan moslashuvchan va intellektual arxitekturalarga o'tish «${topic}» tizimining barqarorligini sifat jihatidan yangi bosqichga olib chiqadi.`;
      }
    } else if (isFirst) {
      ch1_2_content += isRu
        ? `В рамках исследования темы **"${topic}"** можно выделить три преобладающих научных направления:
- **Классический нормативный подход:** акцентирует внимание на соблюдении регламентов, алгоритмов и стандартов;
- **Функционально-системный подход:** изучает обратные связи и динамическое распределение ресурсных потоков;
- **Инновационно-ориентированный подход:** базируется на непрерывном внедрении интеллектуальных цифровых решений.

Интеграция этих подходов позволяет нивелировать недостатки отдельных изолированных методов и выстроить устойчивую модель исследования, отвечающую современным вызовам дисциплины "${subject}".`
        : `"${topic}" mavzusini tadqiq etishda jahon ilmiy hamjamiyatida bir necha yetakchi ilmiy maktablar va konseptual yo'nalishlar shakllangan:
1. **Klassik deterministik maktab:** Jarayonlarni qat'iy standartlar va qoidalar asosida tashkil etishni ilgari suradi;
2. **Kibernetik va tizimli maktab:** Tizimni o'zaro ta'sirlashuvchi ko'p parametrli tarmoq sifatida talqin qiladi;
3. **Zamonaviy intellektual paradigma:** Sun'iy intellekt, raqamli tahlil va inson omili uyg'unligiga tayanadi.

Ushbu nazariy modellarning eng kuchli elementlarini integratsiyalashgan holda qo'llash "${subject}" sohasida yuqori amaliy samaradorlikni kafolatlaydi hamda tizimli xatarlarni oldindan prognozlash imkonini beradi.`;
    } else {
      ch1_2_content += isRu
        ? `Методологический синтез концептуальных моделей по теме **"${topic}"** предполагает использование количественных и качественных критериев верификации. В современной науке моделирование исследуемых процессов осуществляется посредством матричного анализа, когнитивного картирования и многокритериальной оптимизации.

Применение данных методологических инструментов позволяет:
1. Выявить скрытые причинно-следственные связи между структурными элементами системы;
2. Оценить эластичность и чувствительность целевых показателей к изменениям управляющих параметров;
3. Обосновать оптимальные пороговые значения функционирования объекта в условиях неопределенности.`
        : `**"${topic}"** mavzusi bo'yicha konseptual modellarning metodologik sintezi miqdoriy va sifat mezonlarini birgalikda qo'llashni taqozo etadi. Zamonaviy ilm-fanda o'rganilayotgan jarayonlarni modellashtirish matritsali tahlil, kognitiv xaritalash va ko'p mezonli optimallashtirish usullari yordamida amalga oshiriladi.

Ushbu metodologik vositalarning qo'llanilishi quyidagi ilmiy imkoniyatlarni yaratadi:
1. Tizimning tarkibiy elementlari o'rtasidagi yashirin sabab-oqibat bog'lanishlarini aniqlash;
2. Maqsadli ko'rsatkichlarning boshqaruv parametrlari o'zgarishiga nisbatan sezgirlik darajasini baholash;
3. Noaniqlik sharoitida obyektning eng maqbul va xavfsiz ishlash chegaralarini ilmiy asoslash.`;
    }

    pages.push({
      pageNumber: curPage++,
      type: "chapter1",
      title: subTitle,
      content: ch1_2_content,
    });
  }

  for (let i = 0; i < ch1_3_pages; i++) {
    const isFirst = i === 0;
    const subTitle = ch1Info.subsections[2] || "1.3. Xorijiy tajriba tahlili";
    let ch1_3_content = `## ${subTitle}${isFirst ? "" : ` (Davomi — ${i + 1}-qism)`}\n\n`;
    if (isFirst && aiChapters?.sub1_3) {
      ch1_3_content += aiChapters.sub1_3;
      if (aiChapters.sub1_3.split(/\s+/).length < 150) {
        ch1_3_content += isRu
          ? `\n\nОбобщение передовой зарубежной практики доказывает, что успешная модернизация сферы «${topic}» опирается на гармонизацию национальных стандартов с международными регламентами.`
          : `\n\nIlg'or xorijiy amaliyotni umumlashtirish shuni isbotlaydiki, «${topic}» sohasini muvaffaqiyatli modernizatsiya qilish milliy standartlarni xalqaro reglamentlar bilan uyg'unlashtirishga tayanadi.`;
      }
    } else if (isFirst) {
      ch1_3_content += isRu
        ? `Анализ международного опыта показывает, что ведущие страны мира уделяют приоритетное внимание институциональной поддержке исследуемой темы **"${topic}"**.

Ключевые уроки зарубежной практики:
- Системное внедрение цифровых платформ и автоматизация рутинных операций;
- Постоянное повышение квалификации кадров и сертификация компетенций;
- Государственно-частное партнерство при масштабировании лучших технологических решений.

Адаптация данных решений с учетом специфики экономики Узбекистана позволяет существенно сократить время внедрения реформ.`
        : `Rivojlangan xorijiy davlatlar tajribasi shuni ko'rsatadiki, "${topic}" masalasi innovatsion ekotizimning eng muhim ustuni sifatida davlat strategiyalari darajasida qo'llab-quvvatlanmoqda.

Xalqaro amaliyotdan mamlakatimiz uchun quyidagi darslar muhim hisoblanadi:
1. **Bosqichma-bosqich joriy etish:** O'zgarishlarni avval tajriba-sinov (pilot) hududlarida tekshirish;
2. **Kadrlar tayyorlash dasturlari:** Yangi tizimlar bo'yicha mutaxassislar malakasini oshirish;
3. **Davlat-xususiy sherikligi:** Xususiy sektor salohiyati va investitsiyalarini faol jalb etish.

Xorijiy modellarni O'zbekistonning milliy-institutsional xususiyatlariga moslashtirgan holda tatbiq etish islohotlar samaradorligini sezilarli darajada oshiradi.`;
    } else {
      ch1_3_content += isRu
        ? `Сравнительный анализ региональных моделей развития темы **"${topic}"** (североамериканской, европейской и восточноазиатской) выявляет существенные различия в механизмах регулирования и финансирования. В странах Европейского союза акцент делается на строгой нормативной стандартизации и экологической устойчивости, тогда как в государствах Восточной Азии (Южная Корея, Сингапур, Япония) драйвером выступают государственные технологические кластеры.

Для Республики Узбекистан наибольшую практическую ценность представляет комбинированная модель, сочетающая нормативную гибкость, целевую государственную поддержку инноваций и активное вовлечение научно-образовательных учреждений в решение прикладных задач отрасли "${subject}".`
        : `**"${topic}"** yo'nalishini rivojlantirishning mintaqaviy modellarini (Shimoliy Amerika, Yevropa Ittifoqi va Sharqiy Osiyo tajribasi) qiyosiy tahlil qilish tartibga solish va moliyalashtirish mexanizmlarida o'ziga xos yondashuvlar mavjudligini ko'rsatadi. Yevropa mamlakatlarida qat'iy sifat standartlari va institutsional nazorat ustuvor bo'lsa, Sharqiy Osiyo davlatlarida (Janubiy Koreya, Singapur, Yaponiya) yuqori texnologiyali innovatsion klasterlar asosiy lokomotiv vazifasini bajaradi.

O'zbekiston Respublikasi sharoitida mazkur xalqaro tajribalarning eng samarali qirralarini uyg'unlashtirgan gibrid modelni shakllantirish, ya'ni davlatning maqsadli dasturlarini oliy ta'lim va ilmiy-tadqiqot muassasalarining amaliy ishlanmalari bilan integratsiya qilish yuqori natija beradi.`;
    }

    pages.push({
      pageNumber: curPage++,
      type: "chapter1",
      title: subTitle,
      content: ch1_3_content,
    });
  }

  // ==========================================
  // CHAPTER 2: AMALIY TADQIQOT VA TAHLIL
  // ==========================================
  const ch2_1_pages = Math.max(1, Math.floor(ch2Pages / 3));
  const ch2_2_pages = Math.max(1, Math.floor(ch2Pages / 3));
  const ch2_3_pages = Math.max(1, ch2Pages - ch2_1_pages - ch2_2_pages);

  for (let i = 0; i < ch2_1_pages; i++) {
    const isFirst = i === 0;
    const subTitle = ch2Info.subsections[0] || "2.1. Hozirgi holat va amaliy tahlil";

    let ch2_1_content = `${isFirst ? `# ${ch2Info.title.toUpperCase()}\n\n## ${subTitle}\n\n` : `## ${subTitle} (Davomi — ${i + 1}-qism)\n\n`}`;

    if (isFirst) {
      if (aiChapters?.sub2_1) {
        ch2_1_content += `${aiChapters.sub2_1}\n\n`;
      } else {
        ch2_1_content += isRu
          ? `Практическое исследование сферы **"${topic}"** в Республике Узбекистан демонстрирует устойчивую положительную динамику. Регуляторные инициативы и модернизация инфраструктуры позволили сформировать базовые институциональные предпосылки для качественного развития.\n\n`
          : `Kurs ishining ushbu bo'limida O'zbekiston Respublikasida **"${topic}"** yo'nalishining bugungi kundagi real holati, dinamikasi va amaliy ko'rsatkichlari tizimli o'rganildi. So'nggi yillarda amalga oshirilgan me'yoriy-huquqiy islohotlar tizimni sifat jihatidan yangi bosqichga ko'tarish uchun mustahkam zamin yaratdi.\n\n`;

        if (aiChapters?.chapter2Content) {
          ch2_1_content += `${aiChapters.chapter2Content}\n\n`;
        }
      }

      // DEFECT 3 FIX: Render topic-grounded verifiable table without unsupported 70%, 85%, 98% stats
      if (aiChapters?.sub2_table) {
        ch2_1_content += renderTableMarkdown(aiChapters.sub2_table);
      } else if (aiChapters?.sub2_table_md) {
        ch2_1_content += `${aiChapters.sub2_table_md}\n\n`;
      } else {
        ch2_1_content += buildDefaultDomainTable(topic, subject, language);
      }
    } else {
      ch2_1_content += isRu
        ? `Детальная интерпретация приведенных аналитических показателей по теме **"${topic}"** свидетельствует о наличии выраженной корреляции между уровнем институционально-технического оснащения и итоговой результативностью профильных организаций.

В ходе эмпирического мониторинга в рамках дисциплины "${subject}" установлены следующие практические закономерности:
1. Внедрение единых цифровых регламентов сокращает время на межуровневое согласование операций и минимизирует вероятность технических ошибок;
2. Систематизация первичного учета и аналитической отчетности повышает достоверность управленческого прогнозирования;
3. Региональные подразделения, внедрившие комплексный контроль качества, демонстрируют более высокую устойчивость к внешним колебаниям.

Таким образом, текущий этап развития характеризуется переходом от точечной модернизации к формированию целостного отраслевого контура.`
        : `**"${topic}"** mavzusi bo'yicha keltirilgan tahliliy va jadval ko'rsatkichlarining chuqur talqini shuni ko'rsatadiki, tashkiliy-texnik jihozlanganlik darajasi bilan soha muassasalarining yakuniy natijadorligi o'rtasida bevosita uzviy bog'liqlik mavjud.

"${subject}" fani doirasida o'tkazilgan empirik monitoring jarayonida quyidagi amaliy qonuniyatlar aniqlandi:
1. Yagona raqamli va uslubiy reglamentlarning joriy etilishi bo'g'inlararo muvofiqlashtirish vaqtini qisqartiradi hamda texnik xatoliklar ehtimolini kamaytiradi;
2. Birlamchi ma'lumotlar bazasi va tahliliy hisobotlarning tizimlashtirilishi boshqaruv qarorlarini qabul qilishda prognozlar ishonchliligini oshiradi;
3. Kompleks sifat nazoratini yo'lga qo'ygan muassasalar tashqi o'zgarishlarga nisbatan yuqori barqarorlikni namoyon etmoqda.

Demak, O'zbekistonda sohaning joriy rivojlanish bosqichi lokal yangilanishlardan yaxlit tizimli transformatsiyaga o'tish bilan tavsiflanadi.`;
    }

    pages.push({
      pageNumber: curPage++,
      type: "chapter2",
      title: subTitle,
      content: ch2_1_content,
    });
  }

  // DEFECT 2 FIX: Sections 2.2 and 2.3 must have unique, non-duplicated content
  for (let i = 0; i < ch2_2_pages; i++) {
    const isFirst = i === 0;
    const subTitle = ch2Info.subsections[1] || "2.2. Mavjud tizimli muammolar";
    let ch2_2_content = `## ${subTitle}${isFirst ? "" : ` (Davomi — ${i + 1}-qism)`}\n\n`;

    if (isFirst && aiChapters?.sub2_2) {
      ch2_2_content += aiChapters.sub2_2;
      if (aiChapters.sub2_2.split(/\s+/).length < 150) {
        ch2_2_content += isRu
          ? `\n\nСвоевременная диагностика перечисленных проблемных зон позволяет предотвратить накопление системных диспропорций и сфокусировать ресурсы на приоритетных участках.`
          : `\n\nSanab o'tilgan muammoli nuqtalarning o'z vaqtida diagnostika qilinishi tizimli nomutanosibliklarning oldini olish va resurslarni eng ustuvor yo'nalishlarga yo'naltirish imkonini beradi.`;
      }
    } else if (isFirst) {
      ch2_2_content += isRu
        ? `Несмотря на достигнутые положительные результаты, детальный анализ выявил ряд сдерживающих факторов в развитии темы **"${topic}"**:
1. **Институциональные и нормативные барьеры:** необходимость актуализации действующих отраслевых стандартов и регламентов в соответствии с международной практикой;
2. **Неравномерность материально-технического оснащения:** сохраняющийся разрыв в уровне обеспеченности современными ресурсами между центральными и региональными структурами;
3. **Методическое и кадровое обеспечение:** потребность в специализированных образовательных программах и практических руководствах для специалистов на местах.

Комплексное устранение данных узких мест является ключевым условием устойчивого масштабирования позитивного опыта.`
        : `Erishilgan dastlabki ijobiy natijalarga qaramay, **"${topic}"** yo'nalishini jadal rivojlantirishda quyidagi tizimli to'siqlar va muammolar saqlanib qolmoqda:
1. **Me'yoriy-huquqiy va uslubiy bo'shliqlar:** amaldagi sohaviy standartlar va yo'riqnomalarni zamonaviy talablar bilan uyg'unlashtirish zarurati;
2. **Infratuzilma va moddiy-texnik ta'minotdagi tafovutlar:** markaz va hududiy bo'g'inlar o'rtasida zamonaviy resurslar bilan ta'minlanganlik darajasining bir xil emasligi;
3. **Malakali kadrlar va amaliy ko'nikmalar taqchilligi:** yangi vositalardan unumli foydalanishga yo'naltirilgan maqsadli o'quv-amaliy dasturlarning yetishmasligi.

Mazkur tizimli muammolarni bartaraf etish sohani uzoq muddatli istiqbolda barqaror rivojlantirishning bosh omilidir.`;
    } else {
      ch2_2_content += isRu
        ? `Углубленный факторный анализ рисков по теме **"${topic}"** показывает, что игнорирование структурных барьеров может приводить к снижению общей эффективности функционирования системы. В частности, недостаточная интеграция информационных баз данных порождает дублирование функций и увеличивает операционную нагрузку на персонал.

Для минимизации выявленных рисков в рамках дисциплины "${subject}" требуется внедрение превентивных механизмов внутреннего аудита, регулярная верификация нормативных показателей и формирование гибкой системы перераспределения ресурсов.`
        : `**"${topic}"** yo'nalishidagi xatarlarning chuqurlashtirilgan omilli tahlili shuni ko'rsatadiki, tarkibiy to'siqlarni o'z vaqtida bartaraf etmaslik tizimning umumiy samaradorligini pasaytirishi mumkin. Xususan, axborot ma'lumotlar bazalarining o'zaro yetarli darajada integratsiya qilinmaganligi funksiyalarning takrorlanishiga va xodimlarning ish yuklamasi ortishiga sabab bo'ladi.

"${subject}" sohasida aniqlangan xatarlarni minimallashtirish uchun ichki auditning profilaktik mexanizmlarini joriy etish, me'yoriy ko'rsatkichlarni muntazam verifikatsiya qilish hamda resurslarni moslashuvchan qayta taqsimlash tizimini shakllantirish talab etiladi.`;
    }

    pages.push({
      pageNumber: curPage++,
      type: "chapter2",
      title: subTitle,
      content: ch2_2_content,
    });
  }

  for (let i = 0; i < ch2_3_pages; i++) {
    const isFirst = i === 0;
    const subTitle = ch2Info.subsections[2] || "2.3. Samaradorlikni oshirish yo'nalishlari";
    let ch2_3_content = `## ${subTitle}${isFirst ? "" : ` (Davomi — ${i + 1}-qism)`}\n\n`;

    if (isFirst && aiChapters?.sub2_3) {
      ch2_3_content += aiChapters.sub2_3;
      if (aiChapters.sub2_3.split(/\s+/).length < 150) {
        ch2_3_content += isRu
          ? `\n\nКомплексная оптимизация процессов по теме «${topic}» создает прочный фундамент для перехода к проактивному управлению качеством.`
          : `\n\n«${topic}» mavzusi bo'yicha jarayonlarni kompleks optimallashtirish sifatni proaktiv boshqarish tizimiga o'tish uchun mustahkam zamin yaratadi.`;
      }
    } else if (isFirst) {
      ch2_3_content += isRu
        ? `Для преодоления выявленных проблем сформирован комплекс мер по оптимизации и повышению результативности направления **"${topic}"**:
1. **Стандартизация и регламентация процессов:** введение типовых регламентов и критериев оценки качества;
2. **Внедрение интеллектуального мониторинга:** использование автоматизированных индикаторов для непрерывного контроля ключевых параметров;
3. **Развитие профессиональных компетенций:** организация модульных курсов повышения квалификации и создание открытых баз знаний.

Реализация этих направлений позволит снизить операционные потери и сформировать устойчивую базу для дальнейшего роста.`
        : `Aniqlangan muammolarni bartaraf etish va **"${topic}"** yo'nalishida amaliy samaradorlikni oshirish uchun quyidagi asosiy yo'nalishlar taklif etiladi:
1. **Jarayonlarni unifikatsiya qilish va standartlashtirish:** faoliyat sifatini baholovchi aniq KPI va mezonlar tizimini joriy etish;
2. **Monitoring va diagnostika mexanizmlarini joriy etish:** jarayonlarning borishini doimiy tahlil qiluvchi axborot-tahliliy vositalarni kengaytirish;
3. **Uzluksiz malaka oshirish tizimini yo'lga qo'yish:** amaliyotchi mutaxassislar uchun modulli treninglar va ochiq metodik qo'llanmalar bazasini yaratish.

Ushbu chora-tadbirlarning amaliyotga tatbiq etilishi resurs sarfini minimallashtirish va xizmat sifatini oshirishga xizmat qiladi.`;
    } else {
      ch2_3_content += isRu
        ? `Методика оценки эффективности оптимизационных мер по теме **"${topic}"** опирается на систему сбалансированных ключевых показателей результативности (KPI). В качестве базовых индикаторов выступают коэффициент полезного использования ресурсов, скорость прохождения информационных потоков и индекс удовлетворенности конечных благополучателей.

Моделирование показывает, что синхронная модернизация организационного и технологического контуров в рамках дисциплины "${subject}" обеспечивает устойчивый мультипликативный эффект и повышает прозрачность всех этапов работы.`
        : `**"${topic}"** yo'nalishida optimallashtirish chora-tadbirlari samaradorligini baholash metodikasi muvozanatlashgan asosiy samaradorlik ko'rsatkichlari (KPI) tizimiga tayanadi. Bazaviy indikatorlar sifatida resurslardan foydalanishning foydali ish koeffitsiyenti, axborot oqimlarining o'tish tezligi hamda yakuniy foydalanuvchilarning qoniqish indeksi olinadi.

Tahliliy modellashtirish shuni ko'rsatadiki, "${subject}" doirasida tashkiliy va texnologik jarayonlarni sinxron modernizatsiya qilish barqaror multiplikativ samara beradi hamda faoliyatning barcha bosqichlarida shaffoflikni ta'minlaydi.`;
    }

    pages.push({
      pageNumber: curPage++,
      type: "chapter2",
      title: subTitle,
      content: ch2_3_content,
    });
  }

  // ==========================================
  // CHAPTER 3: STRATEGIK ISTIQBOLLAR VA TAKLIFLAR
  // ==========================================
  const ch3_1_pages = Math.max(1, Math.floor(ch3Pages / 3));
  const ch3_2_pages = Math.max(1, Math.floor(ch3Pages / 3));
  const ch3_3_pages = Math.max(1, ch3Pages - ch3_1_pages - ch3_2_pages);

  for (let i = 0; i < ch3_1_pages; i++) {
    const isFirst = i === 0;
    const subTitle = ch3Info.subsections[0] || "3.1. Rivojlantirishning «Yo'l xaritasi»";
    let ch3_1_content = `${isFirst ? `# ${ch3Info.title.toUpperCase()}\n\n## ${subTitle}\n\n` : `## ${subTitle} (Davomi — ${i + 1}-qism)\n\n`}`;

    if (isFirst && aiChapters?.sub3_1) {
      ch3_1_content += `${aiChapters.sub3_1}`;
      if (aiChapters.sub3_1.split(/\s+/).length < 150) {
        ch3_1_content += isRu
          ? `\n\nРеализация данной «Дорожной карты» в соответствии со Стратегией «Узбекистан — 2030» обеспечивает согласованность действий всех профильных ведомств.`
          : `\n\nMazkur «Yo'l xaritasi»ning «O'zbekiston — 2030» strategiyasi maqsadlariga uyg'un holda amalga oshirilishi barcha mas'ul bo'g'inlar faoliyatining o'zaro muvofiqligini ta'minlaydi.`;
      }
    } else if (isFirst) {
      ch3_1_content += isRu
        ? `Поэтапное развитие темы **"${topic}"** предлагается реализовывать на базе трехэтапной «Дорожной карты»:
- **1 этап (Подготовительный, 1–6 мес.):** Инвентаризация нормативно-методической базы, разработка регламентов и запуск пилотных площадок;
- **2 этап (Основной, 6–18 мес.):** Масштабирование апробированных решений, интеграция цифровых компонентов и обучение профильных специалистов;
- **3 этап (Финальный, 18–24 мес.):** Выход на проектные мощности, организация регулярного аудита качества и выход на международные стандарты.`
        : `**"${topic}"** yo'nalishini bosqichma-bosqich rivojlantirish maqsadida quyidagi 3 bosqichli «Yo'l xaritasi» taklif etiladi:
- **1-bosqich (Tayyorgarlik va metodik asoslash, 1–6 oy):** Me'yoriy hujjatlarni xatlovdan o'tkazish, tajriba-sinov loyihasini yo'lga qo'yish;
- **2-bosqich (Asosiy joriy etish va ko'lamlashtirish, 6–18 oy):** Samarali modellarni amaliyotga keng tatbiq qilish, mutaxassislar malakasini oshirish;
- **3-bosqich (Monitoring va xulosaviy baholash, 18–24 oy):** Barqaror sifat nazorati tizimini shakllantirish va xalqaro tajriba bilan integratsiyalashuv.`;

      if (aiChapters?.chapter3Content) {
        ch3_1_content += `\n\n### Strategik mexanizmlar va takliflar\n${aiChapters.chapter3Content}`;
      }
    } else {
      ch3_1_content += isRu
        ? `Институциональное обеспечение реализации «Дорожной карты» по теме **"${topic}"** предполагает четкое распределение зон ответственности между участниками процесса. На каждом этапе фиксируются верифицируемые контрольные точки (milestones) и индикаторы выполнения целевых задач.

Особое внимание уделяется созданию механизмов обратной связи, позволяющих оперативно корректировать параметры внедрения инновационных решений в сфере "${subject}" с учетом региональной специфики и обратной связи от профильных специалистов.`
        : `**"${topic}"** mavzusi bo'yicha «Yo'l xaritasi»ni amalga oshirishning institutsional ta'minoti jarayon ishtirokchilari o'rtasida mas'uliyat doiralarini aniq taqsimlashni nazarda tutadi. Har bir bosqichda tekshirilishi mumkin bo'lgan nazorat nuqtalari (indikatorlar) va maqsadli ko'rsatkichlar qayd etib boriladi.

Shuningdek, "${subject}" sohasida innovatsion yechimlarni joriy etish parametrlarini hududiy xususiyatlar hamda amaliyotchi mutaxassislarning takliflari asosida tezkorlik bilan moslashtirib borishga xizmat qiluvchi qayta aloqa mexanizmlarini yaratishga alohida e'tibor qaratiladi.`;
    }

    pages.push({
      pageNumber: curPage++,
      type: "chapter3",
      title: subTitle,
      content: ch3_1_content,
    });
  }

  for (let i = 0; i < ch3_2_pages; i++) {
    const isFirst = i === 0;
    const subTitle = ch3Info.subsections[1] || "3.2. Ijtimoiy-iqtisodiy samaradorlik";
    let ch3_2_content = `## ${subTitle}${isFirst ? "" : ` (Davomi — ${i + 1}-qism)`}\n\n`;

    if (isFirst && aiChapters?.sub3_2) {
      ch3_2_content += aiChapters.sub3_2;
      if (aiChapters.sub3_2.split(/\s+/).length < 150) {
        ch3_2_content += isRu
          ? `\n\nДолгосрочная социально-экономическая устойчивость предложенных решений подтверждается снижением трансакционных издержек и ростом качества конечного результата.`
          : `\n\nTaklif etilgan yechimlarning uzoq muddatli ijtimoiy-iqtisodiy barqarorligi operatsion xarajatlarning qisqarishi va yakuniy natija sifatining oshishi bilan tasdiqlanadi.`;
      }
    } else if (isFirst) {
      ch3_2_content += isRu
        ? `Оценка ожидаемого эффекта от внедрения предложенных мер по теме **"${topic}"** выражается в следующих аспектах:
- **Организационный эффект:** устранение дублирующих операций и повышение прозрачности взаимодействий;
- **Качественный эффект:** рост объективности аналитических оценок и минимизация влияния субъективного фактора;
- **Социально-экономический эффект:** сбалансированное распределение ресурсов и обеспечение долгосрочной устойчивости.`
        : `**"${topic}"** mavzusi bo'yicha ishlab chiqilgan ilmiy takliflarning amaliyotga joriy etilishidan kutilayotgan samaradorlik quyidagi yo'nalishlarda namoyon bo'ladi:
- **Tashkiliy samaradorlik:** ortiqcha byurokratik jarayonlar va takrorlanishlarning qisqarishi;
- **Sifat samaradorligi:** tahliliy xulosalarning asoslanganlik darajasi ortishi va xatolar xavfining kamayishi;
- **Ijtimoiy-iqtisodiy samaradorlik:** resurslardan tejamkor va maqsadli foydalanish imkoniyatining kengayishi.`;
    } else {
      ch3_2_content += isRu
        ? `Комплексный расчет перспективной отдачи от модернизации направления **"${topic}"** учитывает как прямые экономические выгоды, так и косвенные социальные эффекты. К прямым выгодам относится экономия рабочего времени специалистов и снижение удельных затрат на сопровождение процессов, а к косвенным — повышение инвестиционной и кадровой привлекательности сектора "${subject}".`
        : `**"${topic}"** yo'nalishini modernizatsiya qilishdan kutilayotgan istiqbolli natijadorlikning kompleks hisobi ham bevosita iqtisodiy nafni, ham bilvosita ijtimoiy samarani qamrab oladi. Bevosita samara mutaxassislar ish vaqtining tejalishi va jarayonlarni yuritish xarajatlarining kamayishida ifodalansa, bilvosita samara "${subject}" sohasining institutsional va kadrlar jozibadorligi ortishida namoyon bo'ladi.`;
    }

    pages.push({
      pageNumber: curPage++,
      type: "chapter3",
      title: subTitle,
      content: ch3_2_content,
    });
  }

  for (let i = 0; i < ch3_3_pages; i++) {
    const isFirst = i === 0;
    const subTitle = ch3Info.subsections[2] || "3.3. Amaliyotga joriy etish tavsiyalari";
    let ch3_3_content = `## ${subTitle}${isFirst ? "" : ` (Davomi — ${i + 1}-qism)`}\n\n`;

    if (isFirst && aiChapters?.sub3_3) {
      ch3_3_content += aiChapters.sub3_3;
      if (aiChapters.sub3_3.split(/\s+/).length < 150) {
        ch3_3_content += isRu
          ? `\n\nСистемное выполнение данных рекомендаций обеспечит непрерывность совершенствования процессов в рамках темы «${topic}».`
          : `\n\nUshbu amaliy tavsiyalarning tizimli bajarilishi «${topic}» doirasidagi jarayonlarni uzluksiz takomillashtirib borishni ta'minlaydi.`;
      }
    } else if (isFirst) {
      ch3_3_content += isRu
        ? `Практические рекомендации по внедрению результатов исследования:
1. Создание постоянно действующей межведомственной рабочей группы по мониторингу качества внедрения решений;
2. Разработка типовых методических указаний для филиалов и профильных организаций;
3. Включение практических модулей по теме в программы подготовки и переподготовки кадров высших учебных заведений.`
        : `Tadqiqot natijalarini amaliyotga tatbiq etish bo'yicha amaliy tavsiyalar:
1. Sohaviy vazirlik va idoralar qoshida yangiliklarni joriy etish bo'yicha doimiy monitoring guruhini tuzish;
2. Tashkilot va muassasalar uchun yagona namunaviy amaliy qo'llanmalarni ishlab chiqish;
3. Oliy ta'lim muassasalarining o'quv rejalariga mavzuga oid yangi amaliy topshiriqlar va laboratoriya ishlarini integratsiya qilish.`;
    } else {
      ch3_3_content += isRu
        ? `Для успешного масштабирования прикладных разработок по теме **"${topic}"** целесообразно организовать научно-практические лаборатории на базе профильных кафедр высших учебных заведений. Взаимодействие академического сообщества с реальным сектором в рамках дисциплины "${subject}" позволит оперативно тестировать пилотные проекты и внедрять передовые стандарты качества.`
        : `**"${topic}"** mavzusi bo'yicha amaliy ishlanmalarni keng miqyosda tatbiq etish uchun oliy ta'lim muassasalarining ixtisoslashgan kafedralari qoshida ilmiy-amaliy laboratoriyalar faoliyatini yo'lga qo'yish maqsadga muvofiqdir. "${subject}" fani doirasida akademik hamjamiyat va amaliyotchi tashkilotlar o'rtasidagi integratsiya pilot loyihalarni tezkor sinovdan o'tkazish va sifat standartlarini joriy etish imkonini beradi.`;
    }

    pages.push({
      pageNumber: curPage++,
      type: "chapter3",
      title: subTitle,
      content: ch3_3_content,
    });
  }

  // ==========================================
  // XULOSA / ЗАКЛЮЧЕНИЕ
  // ==========================================
  for (let i = 0; i < pConcPages; i++) {
    const isFirst = i === 0;
    let concContent = "";

    if (aiChapters?.xulosaContent && isFirst) {
      concContent = `${isRu ? "# ЗАКЛЮЧЕНИЕ И ПРАКТИЧЕСКИЕ РЕКОМЕНДАЦИИ" : "# XULOSA VA AMALIY TAVSIYALAR"}\n\n${aiChapters.xulosaContent}`;
    } else {
      concContent = isRu
        ? isFirst
          ? `# ЗАКЛЮЧЕНИЕ И ПРАКТИЧЕСКИЕ РЕКОМЕНДАЦИИ

На основе проведенного в рамках курсовой работы комплексного исследования по теме **"${topic}"** сформулированы следующие научные и прикладные выводы:
1. **Теоретическое обобщение:** Тема представляет собой важное звено современного научного знания в области "${subject}", требующее системного междисциплинарного подхода.
2. **Оценка состояния:** В Узбекистане создана необходимая база для ускоренного развития сектора, однако сохраняются задачи по повышению кадрового и методического потенциала.
3. **Практические ориентиры:** Разработанная дорожная карта обеспечивает сбалансированное и поэтапное внедрение решений.
4. **Рекомендации:** Сформированные предложения направлены на повышение практической отдачи и могут быть использованы профильными организациями.`
          : `# РЕКОМЕНДАЦИИ И ВЫВОДЫ (Продолжение)

Сформированные прикладные рекомендации адресованы профильным органам управления и учебным заведениям:
- Интеграция практических кейсов по исследуемой теме в образовательные программы бакалавриата;
- Обеспечение непрерывного мониторинга качества внедряемых решений;
- Создание профессиональных отраслевых сообществ для регулярного обмена передовым опытом.`
        : isFirst
          ? `# XULOSA VA AMALIY TAVSIYALAR

"${subject}" fani doirasida **"${topic}"** mavzusida olib borilgan mazkur keng qamrovli tadqiqot natijalari asosida quyidagi ilmiy va amaliy xulosalar shakllantirildi:
1. **Nazariy xulosa:** "${topic}" zamonaviy ilmiy-amaliy taraqqiyotning ajralmas bo'g'ini bo'lib, uning tizimli tashkil etilishi soha barqarorligining muhim garovidir.
2. **Amaliy holat bahosi:** O'zbekistonda amalga oshirilayotgan islohotlar sohani rivojlantirishga xizmat qilayotgan bo'lsada, uslubiy ta'minot va kadrlar tayyorlash borasida tizimli choralar ko'rilishi zarur.
3. **Rivojlantirish yo'llari:** Taklif etilgan bosqichma-bosqich «Yo'l xaritasi» sohada ilg'or yechimlarni xatarlarsiz tatbiq qilish imkonini beradi.
4. **Amaliy tavsiyalar:** Ishlab chiqilgan ilmiy takliflar ta'lim va amaliyot muassasalarida sifatni oshirishning mustahkam asosidir.`
          : `# AMALIY TAVSIYALAR (Davomi)

Oliy ta'lim muassasalari va soha tashkilotlari uchun quyidagi amaliy tavsiyalar taqdim etiladi:
- O'quv dasturlariga mavzuga doir yangi laboratoriya va amaliy keyslarni kiritish;
- Soha mutaxassislari uchun muntazam malaka oshirish kurslarini tashkil etish;
- Ilmiy izlanishlar natijalarini amaliyotga joriy etish bo'yicha doimiy hamkorlik mexanizmini yaratish.`;
    }

    pages.push({
      pageNumber: curPage++,
      type: "conclusion",
      title: isRu ? "ЗАКЛЮЧЕНИЕ" : "XULOSA",
      content: concContent,
    });
  }

  // ==========================================
  // ADABIYOTLAR / СПИСОК ЛИТЕРАТУРЫ (DEFECT 4 FIX: Topic-Specific Real GOST Sources)
  // ==========================================
  const rawRefs =
    aiChapters?.references &&
    Array.isArray(aiChapters.references) &&
    aiChapters.references.length >= 10
      ? aiChapters.references
      : getDomainReferences(topic, subject, language);

  // Clean and ensure numbered GOST list
  const cleanedRefs = rawRefs.map((r, idx) => {
    const clean = r.replace(/^\d+[\.\)]\s*/, "").trim();
    return `${idx + 1}. ${clean}`;
  });

  const refsHalf = Math.ceil(cleanedRefs.length / pLitPages);

  for (let i = 0; i < pLitPages; i++) {
    const isFirst = i === 0;
    const sliceStart = i * refsHalf;
    const sliceEnd = sliceStart + refsHalf;
    const pageRefs = cleanedRefs.slice(sliceStart, sliceEnd);

    const refTitle = isRu
      ? isFirst
        ? "СПИСОК ИСПОЛЬЗОВАННОЙ ЛИТЕРАТУРЫ (ГОСТ)"
        : "СПИСОК ИСПОЛЬЗОВАННОЙ ЛИТЕРАТУРЫ (Продолжение)"
      : isFirst
        ? "FOYDALANILGAN ADABIYOTLAR RO'YXATI (GOST)"
        : "FOYDALANILGAN ADABIYOTLAR RO'YXATI (Davomi)";

    pages.push({
      pageNumber: curPage++,
      type: "references",
      title: isRu ? "СПИСОК ЛИТЕРАТУРЫ" : "ADABIYOTLAR RO'YXATI",
      content: `# ${refTitle}\n\n${pageRefs.join("\n")}`,
    });
  }

  // Safety pad: ensure pages.length === targetPages
  while (pages.length < targetPages) {
    const pNum = pages.length + 1;
    pages.push({
      pageNumber: pNum,
      type: "appendix",
      title: isRu ? `ПРИЛОЖЕНИЕ ${pNum - targetPages + 1}` : `ILOVA ${pNum - targetPages + 1}`,
      content: isRu
        ? `# ПРИЛОЖЕНИЕ ${pNum - targetPages + 1}\n\n### Дополнительные аналитические расчеты и материалы\n\nВ данном приложении представлены вспомогательные систематизированные данные по теме **"${topic}"**. Материалы дополняют основные выводы исследования и подтверждают их практическую обоснованность.`
        : `# ILOVA ${pNum - targetPages + 1}\n\n### Qo'shimcha tahliliy materiallar va hisob-kitoblar\n\nMazkur ilovada **"${topic}"** mavzusi bo'yicha qo'shimcha uslubiy va statistik tahlillar keltirilgan. Ushbu ma'lumotlar asosiy matnda keltirilgan ilmiy xulosalarni to'ldiradi va ularning amaliy asoslanganligini tasdiqlaydi.`,
    });
  }

  // Never cut the layout down to targetPages: below 11 pages the chapters, conclusion and
  // references do not fit, and slicing silently dropped them from short referats.
  return applyAiSectionsToPages(pages, aiChapters);
}

// The writer already rejects sections well under their budget; this only guards against
// near-empty replies. Short referat sections are ~45-70 words, so a higher bar would put the
// template text back in place of good AI text.
const MIN_AI_SECTION_WORDS = 25;

/** 10–40 pages is what one request can write in time (see lib/academic/section-writer). */
function clampCourseworkPages(raw: unknown): number {
  const n = parseInt(String(raw ?? ""), 10);
  return Math.max(10, Math.min(40, Number.isFinite(n) ? n : 19));
}

function countWordsIn(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Split text at paragraph boundaries into `n` parts of roughly equal word count. */
function splitIntoPageChunks(text: string, n: number): string[] {
  const paras = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (n <= 1 || paras.length <= 1) return [text.trim()];
  const perChunk = countWordsIn(text) / n;
  const chunks: string[][] = [[]];
  let acc = 0;
  for (const p of paras) {
    if (acc >= perChunk * chunks.length && chunks.length < n && chunks[chunks.length - 1].length) {
      chunks.push([]);
    }
    chunks[chunks.length - 1].push(p);
    acc += countWordsIn(p);
  }
  return chunks.map((c) => c.join("\n\n"));
}

/**
 * The page builder above lays out a fixed skeleton where only the first page of each
 * section receives AI text and the "(Davomi)" pages fall back to generic filler.
 * When the AI wrote a section, spread that real text over all of the section's pages
 * instead, and drop pages that would otherwise only hold filler.
 */
function applyAiSectionsToPages(
  pages: CourseworkPage[],
  aiChapters?: CourseworkAiChapters
): CourseworkPage[] {
  if (!aiChapters) return pages;

  const keyFor = new Map<number, string>();
  const titlesByType = new Map<string, string[]>();
  pages.forEach((page, idx) => {
    if (page.type === "intro") keyFor.set(idx, "kirishContent");
    else if (page.type === "conclusion") keyFor.set(idx, "xulosaContent");
    else if (/^chapter[123]$/.test(page.type)) {
      const titles = titlesByType.get(page.type) ?? [];
      if (!titles.includes(page.title)) titles.push(page.title);
      titlesByType.set(page.type, titles);
      const sub = titles.indexOf(page.title) + 1;
      if (sub <= 3) keyFor.set(idx, `sub${page.type.slice(-1)}_${sub}`);
    }
  });

  const groups = new Map<string, number[]>();
  keyFor.forEach((key, idx) => groups.set(key, [...(groups.get(key) ?? []), idx]));

  const replaced = new Map<number, string | null>();
  groups.forEach((indexes, key) => {
    const text = aiChapters[key as keyof CourseworkAiChapters];
    if (typeof text !== "string" || countWordsIn(text) < MIN_AI_SECTION_WORDS) return;

    const first = pages[indexes[0]].content;
    const prefix =
      key === "kirishContent" || key === "xulosaContent"
        ? (first.match(/^# [^\n]*\n+/m)?.[0] ?? "")
        : (first.match(/^[\s\S]*?^## [^\n]*\n+/m)?.[0] ?? "");

    let body = text.trim();
    if (key === "sub2_1") {
      const table = aiChapters.sub2_table
        ? renderTableMarkdown(aiChapters.sub2_table)
        : aiChapters.sub2_table_md || "";
      if (table) body += `\n\n${table.trim()}`;
    }

    const chunks = splitIntoPageChunks(body, indexes.length);
    indexes.forEach((pageIdx, i) => {
      if (i === 0) replaced.set(pageIdx, `${prefix}${chunks[0] ?? ""}`.trim());
      else replaced.set(pageIdx, chunks[i] ? chunks[i] : null);
    });
  });

  if (replaced.size === 0) return pages;

  const result: CourseworkPage[] = [];
  pages.forEach((page, idx) => {
    if (!replaced.has(idx)) {
      result.push(page);
      return;
    }
    const content = replaced.get(idx);
    if (content) result.push({ ...page, content });
  });
  return result.map((page, idx) => ({ ...page, pageNumber: idx + 1 }));
}

/**
 * Validates coursework pages before sending response to ensure zero defects.
 */
export function validateCoursework(
  topic: string,
  pages: CourseworkPage[],
  _aiChapters?: CourseworkAiChapters
): CourseworkValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const cleanTopicLower = topic.trim().toLowerCase();

  // 1. Topic presence in Title and Intro
  const titlePage = pages.find((p) => p.type === "title");
  if (!titlePage || !titlePage.content.toLowerCase().includes(cleanTopicLower)) {
    errors.push("Titul varag'ida foydalanuvchi kiritgan mavzu to'liq aks ettirilmagan.");
  }

  // 2. Section uniqueness between 2.1, 2.2, and 2.3
  const p2_1 = pages.find((p) => p.type === "chapter2" && p.title.includes("2.1"));
  const p2_2 = pages.find((p) => p.type === "chapter2" && p.title.includes("2.2"));
  const p2_3 = pages.find((p) => p.type === "chapter2" && p.title.includes("2.3"));

  if (p2_1 && p2_2) {
    const sim21_22 = computeJaccardSimilarity(p2_1.content, p2_2.content);
    if (sim21_22 > 0.6) {
      errors.push(
        `2.1 va 2.2 bo'limlar orasida takrorlanish darajasi yuqori (${Math.round(sim21_22 * 100)}%).`
      );
    }
  }

  if (p2_2 && p2_3) {
    const sim22_23 = computeJaccardSimilarity(p2_2.content, p2_3.content);
    if (sim22_23 > 0.6) {
      errors.push(
        `2.2 va 2.3 bo'limlar orasida takrorlanish darajasi yuqori (${Math.round(sim22_23 * 100)}%).`
      );
    }
  }

  // 3. No unsupported fabricated stats presented as facts
  for (const page of pages) {
    if (
      page.content.includes("aniqlikni esa 98 foizga yetkazish mumkin") ||
      page.content.includes("точность до 98%")
    ) {
      errors.push("Hujjatda asossiz 98% aniqlik ko'rsatkichi fakt sifatida keltirilgan.");
    }
  }

  // 4. References verification
  const refPage = pages.find((p) => p.type === "references");
  if (!refPage) {
    errors.push("Adabiyotlar ro'yxati sahifasi topilmadi.");
  } else {
    const count = refPage.content.split("\n").filter((l) => /^\d+\./.test(l.trim())).length;
    if (count < 5) {
      warnings.push(`Adabiyotlar soni kam (${count} ta).`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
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

    // 1. Authentication & Quota Enforcement
    if (!userId) {
      return NextResponse.json(
        {
          error: "Avtorizatsiya talab etiladi",
          requireLogin: true,
          message:
            "Kurs ishi yordamchisidan foydalanish uchun profilingizga kiring yoki ro'yxatdan o'ting.",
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
        feature: "COURSEWORK",
        status: "QUOTA_EXCEEDED",
        errorCode: "LIMIT_EXCEEDED",
      });
      return NextResponse.json(
        {
          error: "Limit reached",
          requireUpgrade: true,
          upgradeMessage:
            limitCheck.error ||
            "Kurs ishi yaratish bo'yicha limitingiz tugadi. Pro yoki Premium tarifga o'ting.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      action,
      subject,
      topic,
      faculty,
      university,
      studentName,
      teacherName,
      year,
      pageCount,
      language = "uz",
      outline: clientOutline,
      templateText = "",
    } = body;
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

    const cleanTopic = String(topic || "")
      .trim()
      .slice(0, 300);
    const cleanSubject = String(subject || "")
      .trim()
      .slice(0, 200);
    const cleanFaculty = String(faculty || "")
      .trim()
      .slice(0, 200);
    const cleanUniversity = String(university || "")
      .trim()
      .slice(0, 200);
    const cleanStudentName = String(studentName || "")
      .trim()
      .slice(0, 150);
    const cleanTeacherName = String(teacherName || "")
      .trim()
      .slice(0, 150);

    const rawImage = String(body.image || body.imageBase64 || "").trim();
    const hasImage = Boolean(rawImage);
    const mimeType = String(body.mimeType || "image/jpeg").trim();

    if ((!cleanTopic && !hasImage) || (!cleanSubject && !hasImage && !cleanTopic)) {
      return NextResponse.json(
        { error: "Fan nomi va Mavzu kiritilishi yoki rasm yuklanishi shart." },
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

    const lang = (language === "ru" || language === "uz-cyrl" ? language : "uz") as
      "uz" | "uz-cyrl" | "ru";
    const effectivePages = String(pageCount || "19")
      .trim()
      .slice(0, 20);
    const cleanEffectivePages = effectivePages.replace(/\s*bet.*$/i, "").trim() || effectivePages;

    const isGenericCourseworkTopicPlaceholder =
      !cleanTopic ||
      cleanTopic === "Rasmdagi mavzular bo'yicha kurs ishi" ||
      cleanTopic === "Rasmdagi mavzular" ||
      cleanTopic.toLowerCase().startsWith("rasmdagi") ||
      Boolean(body.imageMode);

    // Multimodal flow: Image is provided without a text topic (or with generic placeholder).
    // 1. Extract all topics/items from image.
    // 2. Generate structured academic coursework for each topic adhering to pageCount.
    if (hasImage && isGenericCourseworkTopicPlaceholder && extractedImage) {
      const isRu = lang === "ru";
      const courseworkPrompt = isRu
        ? `Вы — профессор вузов Узбекистана по стандартам МОВСО РУз.
Перед вами загруженное изображение со списком тем курсовых работ.
ИНСТРУКЦИЯ:
1. Внимательно извлеките ВСЕ темы, вопросы или пункты, перечисленные на изображении (Extract all topics/items listed in the uploaded image).
2. Для КАЖДОЙ извлечённой темы подготовьте структурированную академическую курсовую работу:
   - Титульные данные и название темы
   - План (содержание из 3 глав)
   - Введение (актуальность, цель, задачи)
   - Основная аналитическая часть
   - Заключение и выводы
   - Список литературы по ГОСТ
3. СТРОГОЕ СОБЛЮДЕНИЕ ОБЪЁМА: Для каждой темы строго соблюдайте целевой объём: ровно ${cleanEffectivePages} страниц на тему.

Предмет: "${cleanSubject || "Профильная дисциплина"}"
${cleanFaculty ? `Факультет: "${cleanFaculty}"\n` : ""}${cleanUniversity ? `ВУЗ: "${cleanUniversity}"\n` : ""}${cleanStudentName ? `Студент: "${cleanStudentName}"\n` : ""}${cleanTeacherName ? `Научный руководитель: "${cleanTeacherName}"\n` : ""}

Форматируйте результат в чистом Markdown с чётким разделением тем (# 1. Тема, # 2. Тема...).`
        : `Siz O'zbekiston Respublikasi Oliy ta'lim, fan va innovatsiyalar vazirligi standartlari bo'yicha kurs ishlari mutaxassisisiz.
Quyidagi rasmda kurs ishi mavzulari yoki fan dasturi keltirilgan.
VAZIFALAR:
1. Yuklangan rasmdagi BARCHA mavzular yoki topshiriqlarni aniq o'qib ajratib oling (Extract all topics/items listed in the uploaded image).
2. Rasmdan topilgan HAR BIR mavzu uchun alohida, to'liq akademik kurs ishini (Reja, Kirish, 3 ta bob, Xulosa, GOST adabiyotlar) tayyorlang.
3. HAJMGA QAT'IY AMAL QILISH: Rasmdagi har bir mavzu uchun belgilangan hajmga qat'iy amal qiling — har bir mavzuga aynan ${cleanEffectivePages} bet hajmda yozilsin!

Fan: "${cleanSubject || "Mutaxassislik fani"}"
${cleanFaculty ? `Fakultet: "${cleanFaculty}"\n` : ""}${cleanUniversity ? `OTM: "${cleanUniversity}"\n` : ""}${cleanStudentName ? `Talaba: "${cleanStudentName}"\n` : ""}${cleanTeacherName ? `Ilmiy rahbar: "${cleanTeacherName}"\n` : ""}

Javobni toza Markdown formatida (# 1. [Mavzu], # 2. [Mavzu]...) tarzida yozing.`;

      try {
        const geminiRes = await generateGeminiContent(courseworkPrompt, {
          systemInstruction: isRu
            ? "Вы — ведущий профессор вузов Узбекистана. Извлеките темы с изображения и подробно раскройте каждую по указанному объёму страниц."
            : "Siz oliy ta'lim professori va kurs ishlari bo'yicha yetakchi ekspertsiz. Rasmdagi barcha mavzularni ajratib olib, har biriga belgilangan sahifalar soni bo'yicha to'liq ish yozib bering.",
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
            feature: "COURSEWORK",
            status: "SUCCESS",
            inputTokens: geminiRes.usage.promptTokenCount,
            outputTokens: geminiRes.usage.candidatesTokenCount,
            model: geminiRes.modelUsed,
          });

          await saveWork({
            userId,
            workType: "Kurs ishi",
            topic: hasImage ? "" : cleanTopic,
            subject: cleanSubject,
            university: cleanUniversity,
            faculty: cleanFaculty,
            studentName: cleanStudentName,
            teacherName: cleanTeacherName,
            language: lang,
            markdown: geminiRes.text,
          });

          return NextResponse.json({
            success: true,
            markdown: geminiRes.text,
            result: geminiRes.text,
            totalPages: effectivePages,
            generatedWith: geminiRes.modelUsed || "gemini-vision-coursework",
            topicsFromImage: true,
          });
        }
      } catch (geminiErr) {
        console.error("[COURSEWORK_IMAGE_GENERATION_FAILED]", geminiErr);
        return NextResponse.json(
          {
            error:
              geminiErr instanceof Error
                ? geminiErr.message
                : "Rasmdagi mavzularni o'qish va kurs ishini shakllantirishda xatolik yuz berdi.",
          },
          { status: 500 }
        );
      }
    }

    // ----------------------------------------------------
    // ACTION: OUTLINE ONLY (Step 2 Preview & Editing)
    // ----------------------------------------------------
    if (action === "outline") {
      const baseOutline = await generateTopicOutline(
        cleanTopic,
        cleanSubject,
        cleanFaculty,
        lang,
        sanitizedTemplate
      );

      return NextResponse.json({
        success: true,
        outline: baseOutline,
      });
    }

    // ----------------------------------------------------
    // ACTION: FULL COURSEWORK GENERATION (Step 3 & 4)
    // ----------------------------------------------------
    // DEFECT 1 FIX: Discard clientOutline if its topic does not strictly match cleanTopic
    const isClientOutlineValid =
      clientOutline &&
      typeof clientOutline === "object" &&
      clientOutline.topic &&
      clientOutline.topic.trim().toLowerCase() === cleanTopic.toLowerCase() &&
      Array.isArray(clientOutline.chapters) &&
      clientOutline.chapters.length >= 3;

    const chosenOutline = isClientOutlineValid
      ? clientOutline
      : await generateTopicOutline(cleanTopic, cleanSubject, cleanFaculty, lang, sanitizedTemplate);

    const data: CourseworkData = {
      subject: cleanSubject,
      topic: cleanTopic,
      faculty: cleanFaculty,
      university: cleanUniversity,
      studentName: cleanStudentName,
      teacherName: cleanTeacherName,
      year: String(year || new Date().getFullYear()).slice(0, 10),
      pageCount: String(clampCourseworkPages(pageCount)),
      language: lang,
      outline: chosenOutline,
    };

    let aiChapters: CourseworkAiChapters | undefined;
    let modelUsed = "docnova-coursework-engine";
    let inputTokens = 0;
    let outputTokens = 0;
    const status = "SUCCESS" as const;
    const errorCode: string | undefined = undefined;

    const architected = buildControlledAcademicPrompt({
      moduleType: "COURSEWORK",
      topic: data.topic,
      subject: data.subject,
      faculty: data.faculty,
      university: data.university,
      studentName: data.studentName,
      teacherName: data.teacherName,
      pageCount: data.pageCount,
      language: lang,
      templateText: sanitizedTemplate,
    });

    try {
      const written = await writeAcademicChapters({
        topic: data.topic,
        subject: data.subject,
        language: lang,
        workLabel: lang === "ru" ? "Курсовая работа" : "Kurs ishi",
        moduleType: "COURSEWORK",
        pageCount: data.pageCount || "19",
        outline: chosenOutline.chapters,
        context: sanitizedTemplate || undefined,
        referencesCount: architected.budget.requiredReferencesCount,
      });
      aiChapters = written.chapters;
      modelUsed = written.modelUsed;
      inputTokens = written.inputTokens;
      outputTokens = written.outputTokens;
    } catch (geminiErr) {
      // No template filler and no charge: the student gets an honest error and keeps the credit.
      console.warn("[GEMINI_COURSEWORK_FAILED]", geminiErr);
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

    const academicPages = generateAcademicPages(data, aiChapters);

    // Validate the generated document
    const validation = validateCoursework(cleanTopic, academicPages, aiChapters);
    if (!validation.isValid) {
      console.warn("[COURSEWORK_VALIDATION_WARNINGS]", validation.errors);
    }

    const rawAcademicMarkdown = academicPages.map((p) => p.content).join("\n\n---\n\n");
    const qualityAudit = auditAndSanitizeAcademicContent(
      rawAcademicMarkdown,
      cleanTopic,
      architected.budget
    );
    const fullAcademicMarkdown = qualityAudit.cleanedText || rawAcademicMarkdown;

    if (outputTokens === 0) {
      outputTokens = Math.ceil(fullAcademicMarkdown.length / 4);
      inputTokens = Math.ceil(JSON.stringify(data).length / 4);
    }

    // Deduct user credits & track usage ONLY after valid content is assembled
    const duration = Date.now() - startTime;
    if (userId) {
      await deductUserAiCredit(userId, "coursework");
      creditDeducted = true;
    }

    trackedUsageId = await trackAIUsage({
      userId,
      plan,
      feature: "COURSEWORK",
      provider: "gemini",
      model: modelUsed,
      status,
      inputTokens,
      outputTokens,
      requestDurationMs: duration,
      errorCode,
    });

    await saveWork({
      userId,
      workType: "Kurs ishi",
      topic: data.topic,
      subject: data.subject,
      university: data.university,
      faculty: data.faculty,
      studentName: data.studentName,
      teacherName: data.teacherName,
      language: lang,
      year: data.year,
      // The page builds its Word file from these pages, so the saved copy keeps the same ones.
      markdown: rawAcademicMarkdown,
    });

    return NextResponse.json({
      success: true,
      result: fullAcademicMarkdown,
      pages: academicPages,
      totalPages: academicPages.length,
      outline: data.outline,
      generatedWith: modelUsed,
      validation: {
        isValid: validation.isValid,
        errors: validation.errors,
        warnings: validation.warnings,
      },
      usage: {
        inputTokens,
        outputTokens,
        durationMs: duration,
      },
    });
  } catch (error: unknown) {
    console.error("Coursework Generation Exception:", error);
    const err = error as Error;

    // Automatic Credit Refund if an error happened after credit deduction
    let creditRefunded = false;
    if (userId && creditDeducted) {
      creditRefunded = await refundUserAiCredit({
        userId,
        usageId: trackedUsageId,
        featureType: "coursework",
        errorCode: "COURSEWORK_EXCEPTION_REFUND",
      });
    } else if (userId) {
      await trackAIUsage({
        userId,
        plan,
        feature: "COURSEWORK",
        provider: "gemini",
        status: "FAILED",
        requestDurationMs: Date.now() - startTime,
        errorCode: "GENERATION_FAILED_NO_CHARGE",
      });
    }

    return NextResponse.json(
      {
        error: err?.message || "Kurs ishini yaratishda xatolik yuz berdi",
        creditRefunded,
        retryable: true,
      },
      { status: 500 }
    );
  }
}
