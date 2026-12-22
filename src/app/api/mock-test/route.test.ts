// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
vi.mock("@/lib/gemini", () => ({ generateGeminiJson: m.ai, CANDIDATE_MODELS: ["fast", "big"] }));

import { POST as start } from "./route";
import { POST as answer } from "./answer/route";

const call = async (route: typeof start, body: unknown) => {
  const res = await route(
    new Request("http://localhost/api/mock-test", { method: "POST", body: JSON.stringify(body) })
  );
  return { status: res.status, json: await res.json() };
};
const ai = (data: unknown) => ({
  data,
  modelUsed: "test-model",
  usage: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2, durationMs: 1 },
});
const setup = { role: "Accountant", difficulty: "Junior", lang: "EN" };
const grade = { score: 12, grammar: "g", content: "c", summary: "s" };
const quotaUses = () =>
  m.track.mock.calls.filter(([u]) => u.feature === "MOCK_TEST" && u.status === "SUCCESS").length;

describe("mock interview", () => {
  // Skip the real pauses between tries.
  const instant = ((run: () => void) => (run(), 0)) as unknown as typeof setTimeout;
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(globalThis, "setTimeout").mockImplementation(instant);
    vi.stubEnv("NEXTAUTH_SECRET", "test-secret");
    m.session.mockResolvedValue({ user: { id: "u1" } });
    m.limit.mockResolvedValue({ allowed: true });
    m.ai.mockResolvedValue(ai({ question: "Q?" }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses the quota once for all five questions, even when it runs out at the start", async () => {
    let { json } = await call(start, setup);
    m.limit.mockResolvedValue({ allowed: false });
    for (let i = 1; i <= 4; i++) {
      const step = await call(answer, { token: json.token, answer: `answer ${i}` });
      expect(step.status).toBe(200);
      expect(step.json.finished).toBe(false);
      json = step.json;
    }
    m.ai.mockResolvedValue(ai(grade));
    const end = await call(answer, { token: json.token, answer: "answer 5" });
    expect(end.json).toEqual({ finished: true, result: grade });
    expect(quotaUses()).toBe(1);
    // The grade sees the position and every answer.
    const [prompt, options] = m.ai.mock.calls.at(-1)!;
    for (let i = 1; i <= 5; i++) expect(prompt).toContain(`answer ${i}`);
    expect(options.systemInstruction).toContain("Accountant");
  });

  it("does not use the quota when the AI fails to start", async () => {
    m.ai.mockRejectedValue(new Error("down"));
    expect((await call(start, setup)).status).toBe(503);
    expect(quotaUses()).toBe(0);
    expect(m.deduct).not.toHaveBeenCalled();
  });

  it("tries again when the fast model is overloaded", async () => {
    m.ai.mockRejectedValueOnce(new Error("503"));
    expect((await call(start, setup)).status).toBe(200);
    expect(m.ai.mock.calls[1][1].models).toEqual(["fast"]);
    expect(m.ai).toHaveBeenCalledTimes(2);
  });

  it("reports a failure instead of inventing a grade", async () => {
    let { json } = await call(start, setup);
    for (let i = 0; i < 4; i++)
      json = (await call(answer, { token: json.token, answer: "a" })).json;
    for (const bad of [{ ...grade, score: null }, { ...grade, content: "" }, {}]) {
      m.ai.mockResolvedValue(ai(bad));
      expect((await call(answer, { token: json.token, answer: "a" })).status).toBe(503);
    }
    // The same answer can be sent again.
    m.ai.mockResolvedValue(ai(grade));
    expect((await call(answer, { token: json.token, answer: "a" })).status).toBe(200);
  });

  it("refuses a changed token, another user's token and an expired one", async () => {
    const { token } = (await call(start, setup)).json;
    const [payload, signature] = token.split(".");
    const state = JSON.parse(Buffer.from(payload, "base64url").toString());
    const forged = Buffer.from(JSON.stringify({ ...state, role: "x" })).toString("base64url");
    expect((await call(answer, { token: `${forged}.${signature}`, answer: "a" })).status).toBe(410);
    expect((await call(answer, { token: "junk", answer: "a" })).status).toBe(410);

    m.session.mockResolvedValue({ user: { id: "u2" } });
    expect((await call(answer, { token, answer: "a" })).status).toBe(410);

    m.session.mockResolvedValue({ user: { id: "u1" } });
    vi.useFakeTimers({ now: Date.now() + 4 * 3600_000, toFake: ["Date"] });
    expect((await call(answer, { token, answer: "a" })).status).toBe(410);
    vi.useRealTimers();
  });

  it("refuses a visitor, a used-up quota and an empty answer", async () => {
    const { token } = (await call(start, setup)).json;
    expect((await call(answer, { token, answer: "  " })).status).toBe(400);
    m.limit.mockResolvedValue({ allowed: false, error: "limit" });
    const over = await call(start, setup);
    expect(over.status).toBe(403);
    expect(over.json.requireUpgrade).toBe(true);
    m.session.mockResolvedValue(null);
    expect((await call(start, setup)).status).toBe(401);
    expect((await call(answer, { token, answer: "a" })).status).toBe(401);
  });
});
