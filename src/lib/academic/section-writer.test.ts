import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGenerateGeminiContent, mockGenerateGeminiJson } = vi.hoisted(() => ({
  mockGenerateGeminiContent: vi.fn(),
  mockGenerateGeminiJson: vi.fn(),
}));

vi.mock("@/lib/gemini", () => ({
  generateGeminiContent: mockGenerateGeminiContent,
  generateGeminiJson: mockGenerateGeminiJson,
}));

import { CHAPTER_KEYS, writeAcademicChapters } from "./section-writer";

const outline = [1, 2, 3].map((n) => ({
  title: `${n}-BOB`,
  subsections: [1, 2, 3].map((s) => `${n}.${s}. Fasl`),
}));

const words = (n: number) => Array.from({ length: n }, (_, i) => `soz${i}`).join(" ");
const usage = {
  promptTokenCount: 10,
  candidatesTokenCount: 10,
  totalTokenCount: 20,
  durationMs: 1,
};

const baseParams = {
  topic: "Raqamli iqtisodiyot",
  subject: "Iqtisodiyot",
  language: "uz" as const,
  workLabel: "Kurs ishi",
  moduleType: "COURSEWORK" as const,
  pageCount: 25,
  outline,
};

describe("writeAcademicChapters", () => {
  beforeEach(() => {
    mockGenerateGeminiContent.mockReset();
    mockGenerateGeminiJson.mockReset();
    mockGenerateGeminiJson.mockResolvedValue({
      data: { references: ["Qonun. — Toshkent, 2023."] },
      modelUsed: "m",
      usage,
    });
  });

  it("writes every section in its own call with a per-section word budget", async () => {
    mockGenerateGeminiContent.mockImplementation(async () => ({
      text: `## Sarlavha\n\n${words(2000)}`,
      modelUsed: "m",
      usage,
    }));

    const result = await writeAcademicChapters(baseParams);

    expect(mockGenerateGeminiContent).toHaveBeenCalledTimes(CHAPTER_KEYS.length);
    for (const key of CHAPTER_KEYS) {
      expect(result.chapters[key]).toBeTruthy();
      expect(result.chapters[key]).not.toMatch(/^#/);
    }
    const prompts = mockGenerateGeminiContent.mock.calls.map(([p]) => String(p));
    expect(prompts.some((p) => p.includes("SIZ HOZIR FAQAT SHU QISMNI YOZASIZ: «KIRISH»"))).toBe(
      true
    );
    expect(prompts.some((p) => p.includes("2.3. Fasl"))).toBe(true);
    expect(result.chapters.references).toHaveLength(1);
  });

  it("asks again when a section comes back too short", async () => {
    let first = true;
    mockGenerateGeminiContent.mockImplementation(async (prompt: string) => {
      if (prompt.includes("«KIRISH»") && first) {
        first = false;
        return { text: words(20), modelUsed: "m", usage };
      }
      return { text: words(2000), modelUsed: "m", usage };
    });

    const result = await writeAcademicChapters({ ...baseParams, only: ["kirishContent"] });

    expect(mockGenerateGeminiContent).toHaveBeenCalledTimes(2);
    expect(String(mockGenerateGeminiContent.mock.calls[1][0])).toContain("juda qisqa");
    expect(result.chapters.kirishContent?.split(" ").length).toBe(2000);
  });

  it("throws instead of returning template text when the AI keeps failing", async () => {
    vi.useFakeTimers();
    mockGenerateGeminiContent.mockRejectedValue(new Error("503 high demand"));

    const pending = expect(
      writeAcademicChapters({ ...baseParams, only: ["sub1_1"] })
    ).rejects.toThrow("503");
    await vi.runAllTimersAsync();
    await pending;
    // First call plus one retry per backoff step.
    expect(mockGenerateGeminiContent).toHaveBeenCalledTimes(4);
    vi.useRealTimers();
  });
});
