export interface Experience {
  id: string;
  company: string;
  role: string;
  period: string;
  description: string;
}

export interface Education {
  id: string;
  school: string;
  degree: string;
  year: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  level: string;
}

export interface CvData {
  personalInfo: {
    fullName: string;
    role: string;
    email: string;
    phone: string;
    location: string;
    website: string;
    summary: string;
  };
  experiences: Experience[];
  education: Education[];
  skills: string[];
  languages: LanguageItem[];
}

/** The example a new visitor sees. */
export const SAMPLE_CV: CvData = {
  personalInfo: {
    fullName: "Alex Johnson",
    role: "Senior Full Stack & AI Muhandis",
    email: "alex.johnson@example.com",
    phone: "+998 (90) 123-45-67",
    location: "Toshkent, O'zbekiston",
    website: "linkedin.com/in/alex-johnson",
    summary:
      "5+ yillik tajribaga ega Full-Stack dasturchi. Next.js, React, Node.js, PostgreSQL va Cloud arxitekturasi bo'yicha yuqori malakali mutaxassis. Yuqori yuklamali FinTech va SaaS loyihalarini noldan loyihalash, optimallashtirish va xavfsiz tizimlarni joriy etish bo'yicha boy amaliy tajribaga ega.",
  },
  experiences: [
    {
      id: "exp-1",
      company: "FinTech Innovations LLC",
      role: "Lead Full Stack Muhandis",
      period: "2022 - Hozirgacha",
      description:
        "• 500,000+ faol foydalanuvchiga ega to'lov tizimining server javob tezligini 45% ga oshirildi.\n• Micro-frontend arxitekturasini yaratib, jamoaviy deploy tezligini 3 baravarga tezlashtirildi.\n• 8 nafar dasturchilar guruhiga texnik rahbarlik va kod tahlili o'tkazildi.",
    },
    {
      id: "exp-2",
      company: "Global Tech Solutions",
      role: "Middle Frontend Dasturchi",
      period: "2020 - 2022",
      description:
        "• Next.js va Tailwind CSS yordamida korporativ SaaS boshqaruv paneli ishlab chiqildi.\n• WebSocket orqali real-vaqt rejimida tranzaksiyalar oqimini vizualizatsiya qiluvchi tizim yaratildi.",
    },
  ],
  education: [
    {
      id: "edu-1",
      school: "Toshkent Axborot Texnologiyalari Universiteti (TATU)",
      degree: "Dasturiy injiniring (Bakalavr)",
      year: "2016 - 2020",
    },
  ],
  skills: [
    "TypeScript",
    "React / Next.js",
    "Node.js",
    "PostgreSQL / Prisma",
    "Tailwind CSS",
    "Docker / CI-CD",
    "REST & GraphQL",
    "AI / LLM API Integration",
  ],
  languages: [
    { id: "lang-1", name: "O'zbek tili", level: "Ona tili" },
    { id: "lang-2", name: "Ingliz tili", level: "Professional (C1 / IELTS 7.5)" },
    { id: "lang-3", name: "Rus tili", level: "Erkin so'zlashuv" },
  ],
};

export const EMPTY_CV: CvData = {
  personalInfo: {
    fullName: "",
    role: "",
    email: "",
    phone: "",
    location: "",
    website: "",
    summary: "",
  },
  experiences: [{ id: "exp-1", company: "", role: "", period: "", description: "" }],
  education: [{ id: "edu-1", school: "", degree: "", year: "" }],
  skills: [],
  // The form has no "add language" button, so leave rows to fill in.
  languages: [
    { id: "lang-1", name: "", level: "" },
    { id: "lang-2", name: "", level: "" },
    { id: "lang-3", name: "", level: "" },
  ],
};

export type CvDraft = CvData & { template: string };

/**
 * Drafts stay in this browser. Each account has its own, so people who share a computer do not
 * see each other's CV.
 */
const draftKey = (userId: string | undefined) => `docnova_cv_draft:${userId ?? "guest"}`;

const text = (value: unknown) => (typeof value === "string" ? value : "");
const list = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : [];

export function parseDraft(raw: string | null): CvDraft | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data?.personalInfo || typeof data.personalInfo !== "object") return null;
    const info = data.personalInfo;
    return {
      template: text(data.template),
      personalInfo: {
        fullName: text(info.fullName),
        role: text(info.role),
        email: text(info.email),
        phone: text(info.phone),
        location: text(info.location),
        website: text(info.website),
        summary: text(info.summary),
      },
      experiences: list(data.experiences).map((item, i) => ({
        id: text(item.id) || `exp-${i}`,
        company: text(item.company),
        role: text(item.role),
        period: text(item.period),
        description: text(item.description),
      })),
      education: list(data.education).map((item, i) => ({
        id: text(item.id) || `edu-${i}`,
        school: text(item.school),
        degree: text(item.degree),
        year: text(item.year),
      })),
      skills: Array.isArray(data.skills)
        ? data.skills.filter((item: unknown) => typeof item === "string")
        : [],
      languages: list(data.languages).map((item, i) => ({
        id: text(item.id) || `lang-${i}`,
        name: text(item.name),
        level: text(item.level),
      })),
    };
  } catch {
    return null;
  }
}

/** A CV started before signing in moves to the account, unless the account already has one. */
export function loadCvDraft(userId: string | undefined): CvDraft | null {
  try {
    const own = parseDraft(localStorage.getItem(draftKey(userId)));
    if (own || !userId) return own;
    const guest = parseDraft(localStorage.getItem(draftKey(undefined)));
    if (guest && saveCvDraft(userId, guest)) localStorage.removeItem(draftKey(undefined));
    return guest;
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses to store it (private mode, storage full). */
export function saveCvDraft(userId: string | undefined, draft: CvDraft): boolean {
  try {
    localStorage.setItem(draftKey(userId), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}
