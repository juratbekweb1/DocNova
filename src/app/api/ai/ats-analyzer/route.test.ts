// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  session: vi.fn(),
  limit: vi.fn(),
  track: vi.fn(),
  save: vi.fn(),
  ai: vi.fn(),
}));

vi.mock("next-auth/next", () => ({ getServerSession: m.session }));
vi.mock("@/lib/auth-options", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => ({ prisma: { atsAnalysis: { create: m.save } } }));
vi.mock("@/lib/limits", () => ({
  checkUserLimit: m.limit,
  trackAIUsage: m.track,
  getUserSubscription: async () => ({ plan: "FREE" }),
}));
vi.mock("@/lib/ai/fair-share", () => ({
  aiFairShareGate: async () => null,
  AiFairShareError: class extends Error {},
}));
vi.mock("@/lib/gemini", () => ({ generateGeminiJson: m.ai, CANDIDATE_MODELS: ["fast", "big"] }));

import { POST } from "./route";

const RESUME = "Dilnoza Karimova, buxgalter. Tajriba: 1C va Excel bilan 3 yil ishladim.";
const answer = (data: object) => ({ data, modelUsed: "fast", usage: {} });
const good = {
  isResume: true,
  keywordScore: 50,
  formatScore: 40,
  completenessScore: 30,
  summary: "Qisqa rezyume.",
  foundKeywords: ["1C", "SAP"],
  missingKeywords: ["excel", "Soliq hisoboti"],
  criticalFixes: ["Telefon yo'q"],
  strengths: [],
  improvementSuggestions: ["Ta'limni qo'shing"],
};

const check = async (body: unknown = { resumeText: RESUME }) => {
  const res = await POST(
    new Request("http://localhost/api/ai/ats-analyzer", {
      method: "POST",
      body: JSON.stringify(body),
    })
  );
  return { status: res.status, json: await res.json() };
};

describe("POST /api/ai/ats-analyzer", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    // Skip the real pauses between tries.
    vi.spyOn(globalThis, "setTimeout").mockImplementation(
      ((run: () => void) => (run(), 0)) as unknown as typeof setTimeout
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    m.session.mockResolvedValue({ user: { id: "u1" } });
    m.limit.mockResolvedValue({ allowed: true });
    m.save.mockResolvedValue({});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("scores from the parts and checks the keywords against the text", async () => {
    m.ai.mockResolvedValue(answer(good));
    const { status, json } = await check();
    expect(status).toBe(200);
    expect(json.overallScore).toBe(41);
    expect(json.foundKeywords).toEqual(["1C"]);
    expect(json.missingKeywords).toEqual(["Soliq hisoboti"]);
    expect(m.track).toHaveBeenCalledTimes(1);
    expect(m.track.mock.calls[0][0].status).toBe("SUCCESS");
  });

  it("gives no score when the AI fails or its answer is incomplete", async () => {
    m.ai.mockRejectedValue(new Error("503"));
    const failed = await check();
    m.ai.mockResolvedValue(answer({ ...good, formatScore: undefined }));
    const partial = await check();
    for (const { status, json } of [failed, partial]) {
      expect(status).toBe(503);
      expect(json.overallScore).toBeUndefined();
    }
    expect(m.track.mock.calls.every(([usage]) => usage.status === "FAILED")).toBe(true);
    expect(m.save).not.toHaveBeenCalled();
  });

  it("says so when the text is not a resume", async () => {
    m.ai.mockResolvedValue(answer({ isResume: false }));
    const { status, json } = await check();
    expect([status, json.code]).toEqual([422, "NOT_A_RESUME"]);
    expect(m.track.mock.calls[0][0].status).toBe("FAILED");
  });

  it("still returns the result when saving the history fails", async () => {
    m.ai.mockResolvedValue(answer(good));
    m.save.mockRejectedValue(new Error("db"));
    expect((await check()).status).toBe(200);
  });

  it("refuses visitors, short text and a used-up limit without calling the AI", async () => {
    expect((await check({ resumeText: "a" })).status).toBe(400);
    m.limit.mockResolvedValue({ allowed: false });
    expect((await check()).status).toBe(403);
    m.session.mockResolvedValue(null);
    expect((await check()).status).toBe(401);
    expect(m.ai).not.toHaveBeenCalled();
  });
});
