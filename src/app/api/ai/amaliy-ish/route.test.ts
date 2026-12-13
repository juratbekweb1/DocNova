import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const {
  mockGetServerSession,
  mockGenerateGeminiJson,
  mockCheckUserLimit,
  mockTrackAIUsage,
  mockDeductUserAiCredit,
  mockRefundUserAiCredit,
  mockGetUserSubscription,
} = vi.hoisted(() => ({
  mockGetServerSession: vi.fn(),
  mockGenerateGeminiJson: vi.fn(),
  mockCheckUserLimit: vi.fn(),
  mockTrackAIUsage: vi.fn(),
  mockDeductUserAiCredit: vi.fn(),
  mockRefundUserAiCredit: vi.fn(),
  mockGetUserSubscription: vi.fn(),
}));

vi.mock("next-auth", () => ({ getServerSession: mockGetServerSession }));
vi.mock("@/lib/auth-options", () => ({ authOptions: {} }));
vi.mock("@/lib/ai/fair-share", () => ({ aiFairShareGate: vi.fn(async () => null) }));
vi.mock("@/lib/gemini", () => ({
  generateGeminiJson: mockGenerateGeminiJson,
  generateGeminiContent: vi.fn(),
}));
vi.mock("@/lib/limits", () => ({
  checkUserLimit: mockCheckUserLimit,
  trackAIUsage: mockTrackAIUsage,
  deductUserAiCredit: mockDeductUserAiCredit,
  refundUserAiCredit: mockRefundUserAiCredit,
  getUserSubscription: mockGetUserSubscription,
}));

import { POST } from "./route";
import { buildAmaliyIshWordHtml, type AmaliyIshDocument } from "@/lib/amaliy-ish-generator";
import { isAnovaTopic } from "@/lib/amaliy-ish-topic";

const ANOVA_WORDS = /anova|dispersion tahlil|fisher|lsd|smena/i;

function regressionProblem(n: number) {
  return {
    condition: `${n}-masala. Korxonada reklama xarajatlari (x, mln so'm) va sotuv hajmi (y, mln so'm) bo'yicha 5 oylik ma'lumotlar berilgan. Juft korrelyatsiya koeffitsiyentini va chiziqli regressiya tenglamasini toping.`,
    initialTable: {
      title: `${n}-jadval. Dastlabki ma'lumotlar`,
      headers: ["Oy", "x", "y"],
      rows: [
        ["1", 2, 10],
        ["2", 3, 12],
        ["3", 5, 15],
        ["4", 7, 19],
        ["5", 8, 21],
      ],
    },
    steps: [
      {
        heading: "1-bosqich. O'rtacha qiymatlar",
        formulas: ["x̄ = 25 / 5 = 5", "ȳ = 77 / 5 = 15,4"],
      },
      {
        heading: "2-bosqich. Korrelyatsiya koeffitsiyenti",
        text: "Pirson korrelyatsiya koeffitsiyenti kovariatsiyaning standart chetlanishlar ko'paytmasiga nisbati sifatida hisoblanadi.",
        formulas: ["r = 0,998"],
        table: {
          title: "Hisoblash jadvali",
          headers: ["x", "y", "x·y"],
          rows: [
            [2, 10, 20],
            [3, 12, 36],
          ],
        },
      },
      {
        heading: "3-bosqich. Regressiya tenglamasi",
        items: ["b = 1,85", "a = 6,15", "ŷ = 6,15 + 1,85x"],
      },
    ],
    answer: "r = 0,998; ŷ = 6,15 + 1,85x",
    interpretation:
      "Reklama xarajatlari va sotuv hajmi o'rtasida juda kuchli to'g'ri korrelyatsion bog'lanish mavjud.",
    recommendations: ["Reklama byudjetini rejalashtirishda regressiya modelidan foydalanish."],
  };
}

function regressionWork(problemCount = 4) {
  return {
    situation: "Savdo korxonasida reklama va sotuv hajmi bog'liqligi",
    introduction: {
      relevance:
        "Korrelyatsion va regression tahlil iqtisodiy ko'rsatkichlar o'rtasidagi bog'lanishlarni miqdoriy baholash imkonini beradi.",
      purpose: "Korrelyatsion va regression tahlil usullarini amaliy masalalarda qo'llash.",
      tasks: ["Korrelyatsiya koeffitsiyentini hisoblash", "Regressiya tenglamasini tuzish"],
      objectAndSubject: "Obyekt: savdo korxonasi; predmet: reklama va sotuv bog'liqligi.",
      methods: ["Pirson korrelyatsiyasi", "Eng kichik kvadratlar usuli"],
    },
    theory: {
      paragraphs: [
        "Korrelyatsion tahlil ikki o'zgaruvchi orasidagi bog'lanish zichligini o'lchaydi.",
        "Regression tahlil natijaviy belgining omil belgiga bog'liqligini tenglama ko'rinishida ifodalaydi.",
      ],
      keyFormulas: [
        {
          name: "Korrelyatsiya koeffitsiyenti",
          formula: "r = cov(x,y) / (σx·σy)",
          note: "-1 ≤ r ≤ 1",
        },
      ],
    },
    problems: Array.from({ length: problemCount }, (_, i) => regressionProblem(i + 1)),
    conclusions: [
      "Reklama va sotuv o'rtasida kuchli korrelyatsiya aniqlandi.",
      "Regressiya modeli sotuvni prognozlash uchun yaroqli.",
    ],
    practicalRecommendations: ["Modelni har chorakda yangilash.", "Omillar sonini ko'paytirish."],
    references: [
      "1. Shodiyev T. Ekonometrika. — Toshkent, 2019.",
      "2. Gujarati D. Basic Econometrics. — McGraw-Hill, 2009.",
      "3. Abdullayev O. Statistika nazariyasi. — Toshkent, 2020.",
    ],
  };
}

function post(body: Record<string, unknown>) {
  return POST(
    new NextRequest("http://localhost:3000/api/ai/amaliy-ish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

describe("POST /api/ai/amaliy-ish topic fidelity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue({ user: { id: "user-amaliy-1" } });
    mockGetUserSubscription.mockResolvedValue({ plan: "PRO" });
    mockCheckUserLimit.mockResolvedValue({ allowed: true });
    mockTrackAIUsage.mockResolvedValue("usage-log-1");
    mockDeductUserAiCredit.mockResolvedValue(undefined);
  });

  it("only treats real dispersion-analysis topics as ANOVA", () => {
    expect(isAnovaTopic("Statistika Korrelyatsion va regression tahlil")).toBe(false);
    expect(isAnovaTopic("Mikroiqtisodiyot Talab va taklif elastikligi")).toBe(false);
    expect(isAnovaTopic("Ekonometrika Fisher tenglamasi va pul miqdori")).toBe(false);
    expect(isAnovaTopic("Bir omilli va ikki omilli dispersion tahlil")).toBe(true);
    expect(isAnovaTopic("One-way ANOVA")).toBe(true);
    expect(isAnovaTopic("Однофакторный дисперсионный анализ")).toBe(true);
  });

  it("writes a non-ANOVA statistics topic entirely from the AI, without ANOVA content", async () => {
    mockGenerateGeminiJson.mockResolvedValue({
      data: regressionWork(4),
      modelUsed: "gemini-2.5-flash",
      usage: { promptTokenCount: 1000, candidatesTokenCount: 5000 },
    });

    const res = await post({
      subject: "Statistika",
      topic: "Korrelyatsion va regression tahlil",
      situation: "Ishlab chiqarish smenalari va xodimlar so'rovi",
      variant: "18-variant",
      problemCount: 4,
      useAi: true,
    });
    const json = await res.json();

    expect(res.status).toBe(200);
    const doc = json.document as AmaliyIshDocument;
    expect(doc.kind).toBe("ai-topic");
    expect(doc.problems).toHaveLength(0);
    expect(doc.topicProblems).toHaveLength(4);
    expect(doc.topicProblems![0].steps.length).toBeGreaterThanOrEqual(3);
    expect(doc.meta.topic).toBe("Korrelyatsion va regression tahlil");
    // The ANOVA sample's situation is replaced with one that fits the topic.
    expect(doc.meta.situation).toBe("Savdo korxonasida reklama va sotuv hajmi bog'liqligi");

    expect(doc.markdown).toContain("Korrelyatsion va regression tahlil");
    expect(doc.markdown).toContain("ŷ = 6,15 + 1,85x");
    expect(doc.markdown).toContain("Hisoblash jadvali");
    expect(doc.markdown).not.toMatch(ANOVA_WORDS);
    expect(doc.markdown).not.toContain("EXCEL");

    const wordHtml = buildAmaliyIshWordHtml(doc);
    expect(wordHtml).toContain("ŷ = 6,15 + 1,85x");
    expect(wordHtml).not.toMatch(ANOVA_WORDS);

    // The prompt asks for the whole work on the topic and forbids ANOVA.
    const prompt = mockGenerateGeminiJson.mock.calls[0][0] as string;
    expect(prompt).toContain("Korrelyatsion va regression tahlil");
    expect(prompt).toContain("AYNAN 4 ta masala");
    expect(prompt).not.toContain("One-Way & Two-Way ANOVA");

    expect(mockDeductUserAiCredit).toHaveBeenCalledWith("user-amaliy-1", "coursework");
    expect(json.creditDeducted).toBe(true);
  });

  it("does not charge and does not return an ANOVA sample when the AI fails on a non-ANOVA topic", async () => {
    mockGenerateGeminiJson.mockRejectedValue(new Error("Gemini timeout"));

    const res = await post({
      subject: "Mikroiqtisodiyot",
      topic: "Talab va taklif elastikligi",
      variant: "5-variant",
      problemCount: 3,
      useAi: true,
    });
    const json = await res.json();

    expect(res.status).toBe(502);
    expect(json.document).toBeUndefined();
    expect(json.creditDeducted).toBe(false);
    expect(mockGenerateGeminiJson).toHaveBeenCalledTimes(2);
    expect(mockDeductUserAiCredit).not.toHaveBeenCalled();
    expect(mockTrackAIUsage).toHaveBeenCalledWith(
      expect.objectContaining({ status: "FAILED", errorCode: "AI_UNAVAILABLE_NO_CHARGE" })
    );
  });

  it("rejects an incomplete or ANOVA-drifted AI reply without charging", async () => {
    const drifted = regressionWork(2);
    drifted.theory.paragraphs = [
      "ANOVA usuli dispersion tahlil asosida guruhlarni taqqoslaydi.",
      "Fisher LSD mezoni va ANOVA jadvali tuziladi.",
      "Dispersion tahlil natijasi ANOVA jadvalida beriladi.",
    ];
    mockGenerateGeminiJson
      .mockResolvedValueOnce({ data: { introduction: { relevance: "faqat kirish" } } })
      .mockResolvedValueOnce({ data: drifted });

    const res = await post({
      subject: "Mikroiqtisodiyot",
      topic: "Talab va taklif elastikligi",
      problemCount: 2,
      useAi: true,
    });

    expect(res.status).toBe(502);
    expect(mockDeductUserAiCredit).not.toHaveBeenCalled();
  });

  it("still serves the default 18-variant ANOVA sample without calling the AI or charging", async () => {
    const res = await post({
      subject: "Iqtisodiyotda ma'lumotlar tahlili",
      topic: "Bir omilli va ikki omilli dispersion tahlil",
      situation: "Ishlab chiqarish smenalari va xodimlar so'rovi",
      variant: "18-variant",
      problemCount: 4,
    });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(mockGenerateGeminiJson).not.toHaveBeenCalled();
    const doc = json.document as AmaliyIshDocument;
    expect(doc.kind).toBe("anova");
    expect(doc.meta.variant).toBe("18-VARIANT");
    expect(doc.problems).toHaveLength(4);
    expect(doc.meta.totalPoints).toBe(10);
    expect(doc.markdown).toContain("ANOVA");
    expect(doc.markdown).toContain("III BOB. AMALIY ISHNI MS EXCEL DASTURIDA BAJARISH METODIKASI");
    expect(mockDeductUserAiCredit).not.toHaveBeenCalled();
    expect(json.creditDeducted).toBe(false);
  });

  it("keeps the calculated ANOVA work with AI enrichment for other dispersion-analysis topics", async () => {
    mockGenerateGeminiJson.mockResolvedValue({
      data: {
        problem1Condition: "Uch filial bo'yicha bir omilli dispersion tahlil o'tkazing.",
        conclusions: ["1-xulosa", "2-xulosa"],
      },
    });

    const res = await post({
      subject: "Ekonometrika",
      topic: "Filiallar samaradorligining dispersion tahlili",
      variant: "12-variant",
      problemCount: 3,
      useAi: true,
    });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.document.kind).toBe("anova");
    expect(json.document.problems).toHaveLength(3);
    expect(json.document.problems[0].condition).toContain("Uch filial");
    expect(mockGenerateGeminiJson.mock.calls[0][0]).toContain("One-Way & Two-Way ANOVA");
    expect(mockDeductUserAiCredit).toHaveBeenCalledTimes(1);
  });
});
