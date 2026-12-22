// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

const m = vi.hoisted(() => ({
  session: vi.fn(),
  limit: vi.fn(),
  track: vi.fn(),
  deduct: vi.fn(),
  ai: vi.fn(),
}));

vi.mock("next-auth", () => ({ getServerSession: m.session }));
vi.mock("@/lib/auth-options", () => ({ authOptions: {} }));
vi.mock("@/lib/limits", () => ({
  checkUserLimit: m.limit,
  trackAIUsage: m.track,
  deductUserAiCredit: m.deduct,
  getUserSubscription: async () => ({ plan: "FREE" }),
}));
vi.mock("@/lib/ai/fair-share", () => ({
  aiFairShareGate: async () => null,
  AiFairShareError: class extends Error {},
}));
vi.mock("@/lib/gemini", () => ({ generateGeminiContent: m.ai, CANDIDATE_MODELS: ["fast", "big"] }));

import { POST } from "./route";

const NOTE = "Men kecha maktabga bordm va oqituvchi bilan gaplashdik u menga yangi kitob berdi";
const FIXED =
  "Men kecha maktabga bordim va o'qituvchi bilan gaplashdik, u menga yangi kitob berdi.";

const write = async (body: unknown) => {
  const res = await POST(
    new Request("http://localhost/api/ai/writer", {
      method: "POST",
      body: JSON.stringify(body),
    }) as NextRequest
  );
  return { status: res.status, json: await res.json() };
};
const answer = (text: string) => ({
  text,
  modelUsed: "fast",
  usage: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2, durationMs: 1 },
});

describe("POST /api/ai/writer", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    // Skip the real pauses between tries.
    vi.spyOn(globalThis, "setTimeout").mockImplementation(
      ((run: () => void) => (run(), 0)) as unknown as typeof setTimeout
    );
    m.session.mockResolvedValue({ user: { id: "u1" } });
    m.limit.mockResolvedValue({ allowed: true });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the corrected text and uses the limit once", async () => {
    m.ai.mockResolvedValue(answer(FIXED));
    const res = await write({ prompt: NOTE, action: "fix" });
    expect(res.json.result).toBe(FIXED);
    expect(m.deduct).toHaveBeenCalledTimes(1);
    expect(m.ai.mock.calls[0][0]).toBe(NOTE);
  });

  it("does not pass off a rewritten text as a correction", async () => {
    m.ai
      .mockResolvedValueOnce(answer(`${FIXED} Shuningdek, ta'lim sifatini oshirish maqsadida ish.`))
      .mockResolvedValue(answer(FIXED));
    expect((await write({ prompt: NOTE, action: "fix" })).json.result).toBe(FIXED);

    m.ai.mockResolvedValue(answer("Boshqa gap."));
    const res = await write({ prompt: NOTE, action: "fix" });
    expect(res.status).toBe(503);
    expect(res.json.result).toBeUndefined();
  });

  it("returns an error, not ready-made text, when the AI is down, and takes nothing", async () => {
    m.ai.mockRejectedValue(new Error("503"));
    for (const action of ["improve", "fix", "summarize", "expand", "write"]) {
      const res = await write({ prompt: NOTE, action });
      expect(res.status).toBe(503);
      expect(res.json.result).toBeUndefined();
    }
    expect(m.deduct).not.toHaveBeenCalled();
    expect(m.track.mock.calls.every(([u]) => u.status === "FAILED")).toBe(true);
  });

  it("asks for bullets only when the page wants resume lines", async () => {
    m.ai.mockResolvedValue(answer("- a"));
    await write({ prompt: NOTE, action: "improve", format: "bullets", jobTitle: "Sotuvchi" });
    await write({ prompt: NOTE, action: "improve" });
    const [resume, letter] = m.ai.mock.calls.map(([, options]) => options.systemInstruction);
    expect(resume).toContain("bullet points");
    expect(resume).toContain("Sotuvchi");
    expect(letter).not.toContain("bullet points");
    for (const rules of [resume, letter]) expect(rules).toContain("Never add numbers");
  });

  it("keeps Russian and Uzbek Cyrillic apart", async () => {
    m.ai.mockResolvedValue(answer("- a"));
    await write({ prompt: "вёл отчёты, работал с 1С" });
    await write({ prompt: "ҳисобот қилдим" });
    const [russian, uzbek] = m.ai.mock.calls.map(([, options]) => options.systemInstruction);
    expect(russian).toContain("answer in Russian");
    expect(uzbek).toContain("Uzbek Cyrillic");
    expect(uzbek).not.toContain("Russian");
  });

  it("refuses visitors, a used-up limit and bad input without calling the AI", async () => {
    expect((await write({ prompt: "  " })).status).toBe(400);
    expect((await write({ prompt: "a", action: "hack" })).status).toBe(400);
    expect((await write({ prompt: "a".repeat(20_001) })).status).toBe(400);
    m.limit.mockResolvedValue({ allowed: false });
    expect((await write({ prompt: "a" })).status).toBe(403);
    m.session.mockResolvedValue(null);
    expect((await write({ prompt: "a" })).status).toBe(401);
    expect(m.ai).not.toHaveBeenCalled();
  });
});
