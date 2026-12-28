import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockGetServerSession,
  mockStreamGeminiChat,
  mockCheckUserLimit,
  mockTrackAIUsage,
  mockDeductUserAiCredit,
  mockGetUserSubscription,
} = vi.hoisted(() => ({
  mockGetServerSession: vi.fn(),
  mockStreamGeminiChat: vi.fn(),
  mockCheckUserLimit: vi.fn(),
  mockTrackAIUsage: vi.fn(),
  mockDeductUserAiCredit: vi.fn(),
  mockGetUserSubscription: vi.fn(),
}));

vi.mock("@/lib/billing/subscription", () => ({
  getUserSubscription: vi.fn(async () => ({ planSlug: "pro" })),
}));
vi.mock("next-auth", () => ({ getServerSession: mockGetServerSession }));
vi.mock("@/lib/auth-options", () => ({ authOptions: {} }));
vi.mock("@/lib/gemini", () => ({ streamGeminiChat: mockStreamGeminiChat }));
vi.mock("@/lib/limits", () => ({
  checkUserLimit: mockCheckUserLimit,
  trackAIUsage: mockTrackAIUsage,
  deductUserAiCredit: mockDeductUserAiCredit,
  getUserSubscription: mockGetUserSubscription,
}));

import { POST } from "./route";
import { AI_PROMPTS } from "@/lib/ai/prompts";
import { __resetFairShareMemory } from "@/lib/ai/fair-share";

const USAGE = {
  promptTokenCount: 120,
  candidatesTokenCount: 30,
  totalTokenCount: 150,
  durationMs: 5,
};

function chatRequest(body: unknown) {
  return new Request("http://localhost/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function* answer(parts: string[], failAfter = false) {
  for (const part of parts) yield part;
  if (failAfter) throw new Error("stream broke");
  return USAGE;
}

describe("POST /api/ai/chat", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    __resetFairShareMemory();
    mockGetServerSession.mockResolvedValue({ user: { id: "user-chat-1", role: "USER" } });
    mockGetUserSubscription.mockResolvedValue({ plan: "PRO" });
    mockCheckUserLimit.mockResolvedValue({ allowed: true, remaining: 10, totalLimit: 200 });
    mockTrackAIUsage.mockResolvedValue("usage-1");
    mockDeductUserAiCredit.mockResolvedValue(undefined);
  });

  it("asks anonymous visitors to sign in and never calls the AI", async () => {
    mockGetServerSession.mockResolvedValue(null);
    const res = await POST(chatRequest({ messages: [{ role: "user", content: "Salom" }] }));
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ requireLogin: true });
    expect(mockStreamGeminiChat).not.toHaveBeenCalled();
    expect(mockTrackAIUsage).not.toHaveBeenCalled();
  });

  it("rejects a conversation that does not end with the user's question", async () => {
    const res = await POST(
      chatRequest({ messages: [{ role: "assistant", content: "Assalomu alaykum!" }] })
    );
    expect(res.status).toBe(400);
    expect(mockStreamGeminiChat).not.toHaveBeenCalled();
  });

  it("rejects a message that is too long", async () => {
    const res = await POST(
      chatRequest({ messages: [{ role: "user", content: "a".repeat(8001) }] })
    );
    expect(res.status).toBe(400);
    expect(mockStreamGeminiChat).not.toHaveBeenCalled();
  });

  it("returns 403 with requireUpgrade when the monthly chat limit is spent", async () => {
    mockCheckUserLimit.mockResolvedValue({
      allowed: false,
      remaining: 0,
      totalLimit: 20,
      code: "LIMIT_EXCEEDED",
      error: "Limitingiz tugadi!",
    });
    const res = await POST(chatRequest({ messages: [{ role: "user", content: "Savol" }] }));
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({
      requireUpgrade: true,
      upgradeMessage: "Limitingiz tugadi!",
    });
    expect(mockCheckUserLimit).toHaveBeenCalledWith("user-chat-1", "chat");
    expect(mockTrackAIUsage).toHaveBeenCalledWith(
      expect.objectContaining({ feature: "CHAT", status: "QUOTA_EXCEEDED" })
    );
    expect(mockStreamGeminiChat).not.toHaveBeenCalled();
  });

  it("says the AI is busy, not that the user's limit is spent, when the site budget is out", async () => {
    mockCheckUserLimit.mockResolvedValue({ allowed: false, code: "GLOBAL_BUDGET_EXCEEDED" });
    const res = await POST(chatRequest({ messages: [{ role: "user", content: "Savol" }] }));
    expect(res.status).toBe(503);
    expect(await res.json()).not.toHaveProperty("requireUpgrade");
  });

  it("passes a picture to the AI and says when the answer was cut short", async () => {
    mockStreamGeminiChat.mockResolvedValue({
      modelUsed: "m",
      chunks: (async function* () {
        yield "Javob";
        return { ...USAGE, truncated: true };
      })(),
    });
    const res = await POST(
      chatRequest({
        messages: [{ role: "user", content: "", images: ["data:image/jpeg;base64,/9j/AA=="] }],
      })
    );
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("«Davom et»");
    expect(mockStreamGeminiChat.mock.calls[0][0][0].images).toEqual([
      { mimeType: "image/jpeg", data: "/9j/AA==" },
    ]);
  });

  it("streams the answer with the whole conversation as context and counts one use", async () => {
    mockStreamGeminiChat.mockResolvedValue({
      modelUsed: "gemini-3.5-flash-lite",
      chunks: answer(["Fotosintez ", "— bu ", "jarayon."]),
    });

    const res = await POST(
      chatRequest({
        messages: [
          { role: "assistant", content: "Assalomu alaykum! Qanday yordam beray?" },
          { role: "user", content: "Fotosintez nima?" },
          { role: "assistant", content: "Bu o'simliklardagi jarayon." },
          { role: "user", content: "Soddaroq tushuntiring" },
        ],
      })
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/plain");
    expect(res.headers.get("X-Chat-Remaining")).toBe("9");
    expect(await res.text()).toBe("Fotosintez — bu jarayon.");

    const [turns, options] = mockStreamGeminiChat.mock.calls[0];
    // The greeting before the first question is dropped: the model expects a user turn first.
    expect(turns).toEqual([
      { role: "user", text: "Fotosintez nima?" },
      { role: "model", text: "Bu o'simliklardagi jarayon." },
      { role: "user", text: "Soddaroq tushuntiring" },
    ]);
    expect(options.systemInstruction).toContain(AI_PROMPTS.STUDY_CHAT_SYSTEM);
    expect(options.systemInstruction).toMatch(/Bugungi sana: \d{4}-\d{2}-\d{2}\./);

    expect(mockDeductUserAiCredit).toHaveBeenCalledWith("user-chat-1", "chat");
    expect(mockTrackAIUsage).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-chat-1",
        plan: "PRO",
        feature: "CHAT",
        model: "gemini-3.5-flash-lite",
        status: "SUCCESS",
        inputTokens: 120,
        outputTokens: 30,
      })
    );
  });

  it("returns 503 and counts nothing when no model can start answering", async () => {
    mockStreamGeminiChat.mockRejectedValue(new Error("All candidate Gemini models failed"));
    const res = await POST(chatRequest({ messages: [{ role: "user", content: "Savol" }] }));
    expect(res.status).toBe(503);
    expect(mockDeductUserAiCredit).not.toHaveBeenCalled();
    expect(mockTrackAIUsage).toHaveBeenCalledWith(
      expect.objectContaining({ feature: "CHAT", status: "FAILED", errorCode: "AI_UNAVAILABLE" })
    );
  });

  it("ends the stream with an error and counts nothing when the answer breaks off", async () => {
    mockStreamGeminiChat.mockResolvedValue({
      modelUsed: "gemini-3.5-flash-lite",
      chunks: answer(["Boshlanishi..."], true),
    });
    const res = await POST(chatRequest({ messages: [{ role: "user", content: "Savol" }] }));
    expect(res.status).toBe(200);
    await expect(res.text()).rejects.toThrow();
    expect(mockDeductUserAiCredit).not.toHaveBeenCalled();
    expect(mockTrackAIUsage).toHaveBeenCalledWith(
      expect.objectContaining({ status: "FAILED", errorCode: "STREAM_INTERRUPTED" })
    );
  });

  it("does not count an empty answer as a use", async () => {
    mockStreamGeminiChat.mockResolvedValue({ modelUsed: "m", chunks: answer([]) });
    const res = await POST(chatRequest({ messages: [{ role: "user", content: "Savol" }] }));
    expect(await res.text()).toContain("javob bera olmadim");
    expect(mockDeductUserAiCredit).not.toHaveBeenCalled();
    expect(mockTrackAIUsage).toHaveBeenCalledWith(
      expect.objectContaining({ status: "FAILED", errorCode: "EMPTY_RESPONSE" })
    );
  });
});
