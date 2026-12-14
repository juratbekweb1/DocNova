// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const {
  mockGetServerSession,
  mockGetUserSubscription,
  mockCheckUserLimit,
  mockTrackAIUsage,
  mockDeductUserAiCredit,
  mockGenerateGeminiJson,
} = vi.hoisted(() => ({
  mockGetServerSession: vi.fn(),
  mockGetUserSubscription: vi.fn(),
  mockCheckUserLimit: vi.fn(),
  mockTrackAIUsage: vi.fn(),
  mockDeductUserAiCredit: vi.fn(),
  mockGenerateGeminiJson: vi.fn(),
}));

vi.mock("next-auth", () => ({
  getServerSession: mockGetServerSession,
}));

vi.mock("@/lib/auth-options", () => ({
  authOptions: {},
}));

vi.mock("@/lib/limits", () => ({
  getUserSubscription: mockGetUserSubscription,
  checkUserLimit: mockCheckUserLimit,
  trackAIUsage: mockTrackAIUsage,
  deductUserAiCredit: mockDeductUserAiCredit,
}));

vi.mock("@/lib/gemini", () => ({
  CANDIDATE_MODELS: ["gemini-primary", "gemini-fallback"],
  generateGeminiJson: mockGenerateGeminiJson,
  GeminiError: class GeminiError extends Error {
    constructor(
      message: string,
      public code: string
    ) {
      super(message);
    }
  },
}));

const { mockFindSlideImages } = vi.hoisted(() => ({ mockFindSlideImages: vi.fn() }));

vi.mock("@/lib/academic/slide-images", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/academic/slide-images")>()),
  findSlideImages: mockFindSlideImages,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    verificationToken: {
      upsert: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}));

import { POST as presentationPost } from "./route";
import { GeminiError } from "@/lib/gemini";
import { AiFairShareError } from "@/lib/ai/fair-share";
import { POST as exportDocxPost } from "../export-docx/route";

describe("Academic presentation rounding & anonymous docx export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue({ user: { id: "user-1", name: "Talaba" } });
    mockGetUserSubscription.mockResolvedValue({ plan: "FREE" });
    mockCheckUserLimit.mockResolvedValue({ allowed: true });
    mockTrackAIUsage.mockResolvedValue(undefined);
    mockDeductUserAiCredit.mockResolvedValue(undefined);
    mockFindSlideImages.mockImplementation(async (queries: string[]) => queries.map(() => null));
  });

  it("asks for an image query per slide and attaches the found photos", async () => {
    mockGenerateGeminiJson.mockResolvedValueOnce({
      data: {
        slides: [
          { title: "Kirish", bulletPoints: ["A"], imageQuery: "solar power plant!" },
          { title: "Natija", bulletPoints: ["B"] },
        ],
      },
      modelUsed: "gemini-test",
      usage: { promptTokenCount: 10, candidatesTokenCount: 10, totalTokenCount: 20, durationMs: 1 },
    });
    const photo = {
      url: "https://upload.wikimedia.org/a.jpg",
      width: 1024,
      height: 683,
      credit: "Wikimedia Commons",
      source: "wikimedia",
    };
    mockFindSlideImages.mockResolvedValueOnce([photo, null]);

    const req = new NextRequest("http://localhost:3000/api/academic/presentation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: "Yashil energetika", slidesCount: 2 }),
    });
    const res = await presentationPost(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(mockGenerateGeminiJson.mock.calls[0][0]).toContain('"imageQuery"');
    expect(mockFindSlideImages).toHaveBeenCalledWith(
      ["solar power plant", ""],
      expect.objectContaining({ fallbackQuery: "solar power plant" })
    );
    expect(json.slides[0].image).toEqual(photo);
    expect(json.slides[1].image).toBeUndefined();
  });

  it("still returns the slides when the photo lookup throws", async () => {
    mockGenerateGeminiJson.mockResolvedValueOnce({
      data: { slides: [{ title: "Kirish", bulletPoints: ["A"] }] },
      modelUsed: "gemini-test",
      usage: { promptTokenCount: 10, candidatesTokenCount: 10, totalTokenCount: 20, durationMs: 1 },
    });
    mockFindSlideImages.mockRejectedValueOnce(new Error("network down"));

    const req = new NextRequest("http://localhost:3000/api/academic/presentation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: "Yashil energetika", slidesCount: 1 }),
    });
    const res = await presentationPost(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.slides).toHaveLength(1);
    expect(json.slides[0].image).toBeUndefined();
  });

  it("rounds fractional slidesCount (e.g. 2.5 from '2-3' range) to an integer count", async () => {
    mockGenerateGeminiJson.mockResolvedValueOnce({
      data: {
        slides: [1, 2, 3].map((n) => ({ title: `Slayd ${n}`, bulletPoints: ["Tezis"] })),
      },
      modelUsed: "gemini-test",
      usage: { promptTokenCount: 10, candidatesTokenCount: 10, totalTokenCount: 20, durationMs: 1 },
    });

    const req = new NextRequest("http://localhost:3000/api/academic/presentation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: "Raqamli iqtisodiyot",
        slidesCount: 2.5,
      }),
    });

    const res = await presentationPost(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(mockGenerateGeminiJson.mock.calls[0][0]).toContain("SLAYDLAR SONI: 3");
    expect(json.slidesCount).toBe(3);
    expect(json.slides.map((s: { slideNumber: number }) => s.slideNumber)).toEqual([1, 2, 3]);
  });

  it("returns a retryable error without charging when Gemini fails", async () => {
    mockGenerateGeminiJson.mockRejectedValue(new Error("Gemini busy"));

    const req = new NextRequest("http://localhost:3000/api/academic/presentation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: "Raqamli iqtisodiyot", slidesCount: 5 }),
    });

    const res = await presentationPost(req);
    const json = await res.json();

    expect(res.status).toBe(503);
    expect(json.retryable).toBe(true);
    expect(mockDeductUserAiCredit).not.toHaveBeenCalled();
  });

  it("tries again with a fresh request when the AI returns broken JSON", async () => {
    mockGenerateGeminiJson
      .mockRejectedValueOnce(
        new (GeminiError as unknown as new (m: string, c: string) => Error)(
          "bad json",
          "PARSE_ERROR"
        )
      )
      .mockResolvedValueOnce({
        data: { slides: [{ title: "Kirish", bulletPoints: ["Tezis"] }] },
        modelUsed: "gemini-test",
        usage: {
          promptTokenCount: 10,
          candidatesTokenCount: 10,
          totalTokenCount: 20,
          durationMs: 1,
        },
      });

    const req = new NextRequest("http://localhost:3000/api/academic/presentation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: "Raqamli iqtisodiyot", slidesCount: 1 }),
    });

    const res = await presentationPost(req);

    expect(res.status).toBe(200);
    expect(mockGenerateGeminiJson).toHaveBeenCalledTimes(2);
    // A different temperature makes the retry a new request, not the cached broken reply.
    const [first, second] = mockGenerateGeminiJson.mock.calls.map((c) => c[1].temperature);
    expect(second).not.toBe(first);
  });

  it("gives up after six failed attempts without charging", async () => {
    mockGenerateGeminiJson.mockRejectedValue(new Error("Gemini busy"));
    const req = new NextRequest("http://localhost:3000/api/academic/presentation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: "Raqamli iqtisodiyot", slidesCount: 1 }),
    });

    const res = await presentationPost(req);

    expect(res.status).toBe(503);
    expect(mockGenerateGeminiJson).toHaveBeenCalledTimes(6);
    expect(mockDeductUserAiCredit).not.toHaveBeenCalled();
    // The slow fallback model is only allowed on the last attempt.
    const opts = mockGenerateGeminiJson.mock.calls.map((c) => c[1]);
    expect(opts[0].models).toEqual(["gemini-primary"]);
    expect(opts[0].timeoutMs).toBeLessThanOrEqual(90_000);
    expect(opts[1].models).toEqual(["gemini-primary"]);
    expect(opts[4].models).toEqual(["gemini-primary"]);
    expect(opts[5].models).toBeUndefined();
  });

  it("rejects a broken request body and caps very long topics", async () => {
    const bad = await presentationPost(
      new NextRequest("http://localhost:3000/api/academic/presentation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "not-json",
      })
    );
    expect(bad.status).toBe(400);
    expect(mockGenerateGeminiJson).not.toHaveBeenCalled();

    mockGenerateGeminiJson.mockResolvedValue({
      data: { slides: [{ title: "A", bulletPoints: ["a"] }] },
      modelUsed: "gemini-test",
      usage: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2, durationMs: 1 },
    });
    await presentationPost(
      new NextRequest("http://localhost:3000/api/academic/presentation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: "uzun ".repeat(5000), slidesCount: 1 }),
      })
    );
    const prompt = mockGenerateGeminiJson.mock.calls[0][0] as string;
    expect(prompt.length).toBeLessThan(12_000);
  });

  it("does not retry when the user's AI budget is used up", async () => {
    mockGenerateGeminiJson.mockRejectedValue(new AiFairShareError("AI_BUDGET", "budget", 60));
    const req = new NextRequest("http://localhost:3000/api/academic/presentation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: "Raqamli iqtisodiyot", slidesCount: 1 }),
    });

    await presentationPost(req);

    expect(mockGenerateGeminiJson).toHaveBeenCalledTimes(1);
  });

  it("plans the deck first, then writes the slides in batches with their planned visuals", async () => {
    const usage = {
      promptTokenCount: 10,
      candidatesTokenCount: 10,
      totalTokenCount: 20,
      durationMs: 1,
    };
    const outline = {
      slides: [
        {
          n: 1,
          type: "title",
          sectionLabel: "Ilmiy taqdimot",
          title: "Bosh",
          focus: "f",
          visual: "photo",
        },
        {
          n: 2,
          type: "content",
          sectionLabel: "I. Asos",
          title: "Dolzarblik",
          focus: "f",
          visual: "chart",
        },
        {
          n: 3,
          type: "section",
          sectionLabel: "I BO‘LIM | ASOS",
          title: "Bo‘lim",
          focus: "f",
          visual: "photo",
        },
        {
          n: 4,
          type: "content",
          sectionLabel: "I. Asos",
          title: "Usullar",
          focus: "f",
          visual: "table",
        },
        {
          n: 5,
          type: "content",
          sectionLabel: "I. Asos",
          title: "Jarayon",
          focus: "f",
          visual: "steps",
        },
        {
          n: 6,
          type: "content",
          sectionLabel: "I. Asos",
          title: "Tavsif",
          focus: "f",
          visual: "compare",
        },
        {
          n: 7,
          type: "content",
          sectionLabel: "I. Asos",
          title: "Natija",
          focus: "f",
          visual: "chart",
        },
        {
          n: 8,
          type: "conclusion",
          sectionLabel: "Xulosa",
          title: "Xulosa",
          focus: "f",
          visual: "cards",
        },
      ],
    };
    const chart = {
      type: "bar",
      title: "T",
      labels: ["A", "B"],
      series: [{ name: "S", values: [1, 2] }],
    };
    const slide = (n: number) => ({
      n,
      title: `Slayd ${n}`,
      cards: [{ heading: "K", points: ["p"] }],
      chart,
      speakerNotes: "nutq",
      imageQuery: "students classroom",
    });
    mockGenerateGeminiJson
      .mockResolvedValueOnce({ data: outline, modelUsed: "gemini-test", usage })
      .mockResolvedValueOnce({
        data: {
          slides: [
            ...[1, 2, 3, 4, 5].map(slide),
            // The AI skipped the planned comparison and wrote no cards.
            {
              n: 6,
              title: "Slayd 6",
              speakerNotes:
                "Birinchi yondashuv arzonroq va soddaroq. Ikkinchi yondashuv tezroq va aniqroq ishlaydi.",
            },
          ],
        },
        modelUsed: "gemini-test",
        usage,
      })
      .mockResolvedValueOnce({
        data: { slides: [7, 8].map(slide) },
        modelUsed: "gemini-test",
        usage,
      });

    const req = new NextRequest("http://localhost:3000/api/academic/presentation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: "Yashil energetika", slidesCount: 8 }),
    });
    const res = await presentationPost(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(mockGenerateGeminiJson).toHaveBeenCalledTimes(3);
    expect(mockGenerateGeminiJson.mock.calls[0][0]).toContain("REJASINI");
    expect(json.slides.map((s: { type: string }) => s.type)).toEqual([
      "title",
      "content",
      "section",
      "content",
      "content",
      "content",
      "content",
      "conclusion",
    ]);
    // Charts stay only on the slides the outline planned them for.
    expect(json.slides.map((s: { chart?: unknown }) => Boolean(s.chart))).toEqual([
      false,
      true,
      false,
      false,
      false,
      false,
      true,
      false,
    ]);
    expect(json.slides[2].sectionLabel).toBe("I BO‘LIM | ASOS");
    // A slide whose planned visual never came still shows its speech as points.
    expect(json.slides[5].cards[0].points).toEqual([
      "Birinchi yondashuv arzonroq va soddaroq.",
      "Ikkinchi yondashuv tezroq va aniqroq ishlaydi.",
    ]);
    expect(mockTrackAIUsage).toHaveBeenCalledWith(
      expect.objectContaining({ status: "SUCCESS", inputTokens: 30, outputTokens: 30 })
    );
  });

  it("fills a small share of unwritten slides from the outline instead of failing", async () => {
    const usage = {
      promptTokenCount: 1,
      candidatesTokenCount: 1,
      totalTokenCount: 2,
      durationMs: 1,
    };
    const slides = Array.from({ length: 6 }, (_, i) => ({
      n: i + 1,
      title: `S${i + 1}`,
      cards: [{ heading: "K", points: ["p"] }],
    }));
    // Every outline attempt comes back empty, so the fixed outline is used.
    for (let i = 0; i < 6; i++) {
      mockGenerateGeminiJson.mockResolvedValueOnce({ data: { slides: [] }, modelUsed: "m", usage });
    }
    mockGenerateGeminiJson.mockResolvedValueOnce({
      data: { slides: slides.slice(0, 5) },
      modelUsed: "m",
      usage,
    });

    const req = new NextRequest("http://localhost:3000/api/academic/presentation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: "Yashil energetika", slidesCount: 6 }),
    });
    const res = await presentationPost(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.slides).toHaveLength(6);
    expect(json.slides[5].type).toBe("conclusion");
    expect(json.slides[5].title).toBe("Xulosa va tavsiyalar");
  });

  it("allows unauthenticated POST /api/academic/export-docx so /academic/image-topics downloads work without login", async () => {
    mockGetServerSession.mockResolvedValueOnce(null);

    const req = new NextRequest("http://localhost:3000/api/academic/export-docx", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: "Kredit portfeli tahlili",
        markdownContent: "# 1. Kredit portfeli tahlili\n\nAsosiy tahliliy matn.",
        workType: "Mustaqil ish",
        language: "uz",
      }),
    });

    const res = await exportDocxPost(req);
    const bytes = new Uint8Array(await res.arrayBuffer());

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    expect(res.headers.get("Content-Disposition")).toContain(".docx");
    // OpenXML .docx files are ZIP archives starting with PK signature
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
  });
});
