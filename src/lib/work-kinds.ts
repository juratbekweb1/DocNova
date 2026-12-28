import { toNewUzbekDeep, type UzScript } from "@/lib/uzbek-new-alphabet";

/** The kinds of finished work a user can find again under "Mening ishlarim". */
export const WORK_KINDS = [
  "coursework",
  "independent",
  "referat",
  "diploma",
  "article",
  "practical",
  "slides",
  "essay",
  "exam",
  "cv",
  "other",
] as const;
export type WorkKind = (typeof WORK_KINDS)[number];

const KIND_PATTERNS: [WorkKind, RegExp][] = [
  ["slides", /prezent|taqdimot|slayd|презент/i],
  ["coursework", /kurs|курсов/i],
  ["diploma", /diplom|bmi|bitiruv|dissert|magistr|диплом/i],
  ["independent", /mustaqil|самостоят/i],
  ["referat", /referat|реферат/i],
  ["article", /maqola|tezis|статья/i],
  ["practical", /amaliy|laborator|практич/i],
  ["essay", /insho|esse|эссе/i],
  ["exam", /imtihon|bilet|nazorat|savol|экзам/i],
];

/** The kind behind a free-text work name such as "Bakalavr Bitiruv Malakaviy Ishi (BMI)". */
export function workKindOf(workType: string): WorkKind {
  return KIND_PATTERNS.find(([, pattern]) => pattern.test(workType))?.[0] ?? "other";
}

const uz = {
  title: "Mening ishlarim",
  subtitle: "Tayyorlagan ishlaringiz shu yerda o'zi saqlanadi: turi va qilingan sanasi bilan.",
  recent: "Oxirgi ishlarim",
  viewAll: "Barchasini ko'rish",
  all: "Hammasi",
  open: "Ochish",
  word: "Word",
  copy: "Nusxalash",
  copied: "Nusxalandi",
  remove: "O'chirish",
  removeAsk: "Shu ish ro'yxatdan o'chirilsinmi?",
  yes: "Ha, o'chir",
  no: "Yo'q",
  back: "Mening ishlarim",
  made: "Qilingan sana",
  create: "Yangi ish boshlash",
  emptyTitle: "Hali ishlaringiz yo'q",
  emptyText: "Kurs ishi, mustaqil ish yoki slayd tayyorlang — u shu yerda o'zi paydo bo'ladi.",
  failed: "Bajarilmadi. Qayta urinib ko'ring.",
  kinds: {
    coursework: "Kurs ishi",
    independent: "Mustaqil ish",
    referat: "Referat",
    diploma: "Diplom ishi",
    article: "Ilmiy maqola",
    practical: "Amaliy ish",
    slides: "Taqdimot",
    essay: "Insho",
    exam: "Imtihon materiali",
    cv: "Rezyume (CV)",
    other: "Hujjat",
  } as Record<WorkKind, string>,
};
export type WorkTexts = typeof uz;

const ru: WorkTexts = {
  title: "Мои работы",
  subtitle: "Готовые работы сохраняются здесь сами: с видом работы и датой.",
  recent: "Последние работы",
  viewAll: "Смотреть все",
  all: "Все",
  open: "Открыть",
  word: "Word",
  copy: "Копировать",
  copied: "Скопировано",
  remove: "Удалить",
  removeAsk: "Удалить эту работу из списка?",
  yes: "Да, удалить",
  no: "Нет",
  back: "Мои работы",
  made: "Дата создания",
  create: "Начать новую работу",
  emptyTitle: "У вас пока нет работ",
  emptyText: "Подготовьте курсовую, самостоятельную работу или слайды — они появятся здесь.",
  failed: "Не получилось. Попробуйте ещё раз.",
  kinds: {
    coursework: "Курсовая работа",
    independent: "Самостоятельная работа",
    referat: "Реферат",
    diploma: "Дипломная работа",
    article: "Научная статья",
    practical: "Практическая работа",
    slides: "Презентация",
    essay: "Эссе",
    exam: "Материал к экзамену",
    cv: "Резюме (CV)",
    other: "Документ",
  },
};

const en: WorkTexts = {
  title: "My works",
  subtitle: "Everything you finish is saved here by itself, with its kind and date.",
  recent: "My latest works",
  viewAll: "View all",
  all: "All",
  open: "Open",
  word: "Word",
  copy: "Copy",
  copied: "Copied",
  remove: "Delete",
  removeAsk: "Delete this work from the list?",
  yes: "Yes, delete",
  no: "No",
  back: "My works",
  made: "Made on",
  create: "Start a new work",
  emptyTitle: "No works yet",
  emptyText: "Prepare a coursework, an independent work or slides and it will appear here.",
  failed: "That did not work. Please try again.",
  kinds: {
    coursework: "Coursework",
    independent: "Independent work",
    referat: "Report",
    diploma: "Diploma thesis",
    article: "Research article",
    practical: "Practical work",
    slides: "Presentation",
    essay: "Essay",
    exam: "Exam material",
    cv: "Resume (CV)",
    other: "Document",
  },
};

const tr: WorkTexts = {
  title: "Çalışmalarım",
  subtitle: "Bitirdiğiniz çalışmalar türü ve tarihiyle burada kendiliğinden saklanır.",
  recent: "Son çalışmalarım",
  viewAll: "Tümünü gör",
  all: "Tümü",
  open: "Aç",
  word: "Word",
  copy: "Kopyala",
  copied: "Kopyalandı",
  remove: "Sil",
  removeAsk: "Bu çalışma listeden silinsin mi?",
  yes: "Evet, sil",
  no: "Hayır",
  back: "Çalışmalarım",
  made: "Yapıldığı tarih",
  create: "Yeni çalışma başlat",
  emptyTitle: "Henüz çalışmanız yok",
  emptyText: "Bir dönem ödevi, bağımsız çalışma veya slayt hazırlayın; burada görünecek.",
  failed: "Olmadı. Lütfen tekrar deneyin.",
  kinds: {
    coursework: "Dönem ödevi",
    independent: "Bağımsız çalışma",
    referat: "Rapor",
    diploma: "Bitirme tezi",
    article: "Bilimsel makale",
    practical: "Uygulama çalışması",
    slides: "Sunum",
    essay: "Deneme",
    exam: "Sınav materyali",
    cv: "Özgeçmiş (CV)",
    other: "Belge",
  },
};

let uzNew: WorkTexts | undefined;

export function workTexts(lang: string, uzScript: UzScript = "old"): WorkTexts {
  if (lang === "ru") return ru;
  if (lang === "en") return en;
  if (lang === "tr") return tr;
  if (uzScript === "new") return (uzNew ??= toNewUzbekDeep(uz) as WorkTexts);
  return uz;
}

const MONTHS: Record<string, string> = {
  uz: "yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr",
  ru: "января февраля марта апреля мая июня июля августа сентября октября ноября декабря",
  en: "January February March April May June July August September October November December",
  tr: "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık",
};
const TASHKENT_MS = 5 * 60 * 60 * 1000;

/** "29-dekabr 2026, 14:05" in Tashkent time, the same on the server and in the browser. */
export function formatWorkDate(iso: string, lang: string): string {
  const date = new Date(new Date(iso).getTime() + TASHKENT_MS);
  const names = MONTHS[lang] ? lang : "uz";
  const month = MONTHS[names].split(" ")[date.getUTCMonth()];
  const time = date.toISOString().slice(11, 16);
  return `${date.getUTCDate()}${names === "uz" ? "-" : " "}${month} ${date.getUTCFullYear()}, ${time}`;
}
