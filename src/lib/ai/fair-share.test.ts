import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/billing/subscription", () => ({
  getUserSubscription: vi.fn(async (id: string) => ({
    planSlug: id.startsWith("pro") ? "pro" : "free",
  })),
}));

import {
  AI_PLAN_LIMITS,
  AiFairShareError,
  __resetFairShareMemory,
  acquireUserSlot,
  aiFairShareGate,
  assertTokenBudget,
  dedupeKey,
  enterRequestSlot,
  getCached,
  leaveRequestSlot,
  recordTokens,
  setCached,
} from "./fair-share";

const ctx = (userId: string, plan: "free" | "pro" | "premium" = "free") => ({
  userId,
  plan,
  inflight: 0,
});

describe("AI fair-share", () => {
  beforeEach(() => __resetFairShareMemory());

  it("caps concurrent generations per user and frees the slot afterwards", async () => {
    const release = await acquireUserSlot(ctx("u1"));
    await expect(acquireUserSlot(ctx("u1"))).rejects.toBeInstanceOf(AiFairShareError);
    // another user is unaffected
    const other = await acquireUserSlot(ctx("u2"));
    await release();
    const again = await acquireUserSlot(ctx("u1"));
    await again();
    await other();
  });

  it("lets parallel calls inside one request share a single slot", async () => {
    const c = ctx("u3");
    await Promise.all([enterRequestSlot(c), enterRequestSlot(c), enterRequestSlot(c)]);
    // a second request from the same free user is refused while the first runs
    await expect(acquireUserSlot(ctx("u3"))).rejects.toMatchObject({ code: "AI_BUSY" });
    await leaveRequestSlot(c);
    await leaveRequestSlot(c);
    await leaveRequestSlot(c);
    const r = await acquireUserSlot(ctx("u3"));
    await r();
  });

  it("stops a user after the hourly token budget and resets next hour", async () => {
    const now = Date.UTC(2026, 11, 1, 10, 5);
    await recordTokens("u4", AI_PLAN_LIMITS.free.tokensPerHour - 1, now);
    await expect(assertTokenBudget(ctx("u4"), now)).resolves.toBeUndefined();
    await recordTokens("u4", 1, now);
    await expect(assertTokenBudget(ctx("u4"), now)).rejects.toMatchObject({ code: "AI_BUDGET" });
    await expect(assertTokenBudget(ctx("u4"), now + 3_600_000)).resolves.toBeUndefined();
  });

  it("serves an identical prompt from cache, scoped per user", async () => {
    const k1 = dedupeKey("u5", ["same prompt", 0.3]);
    const k2 = dedupeKey("u6", ["same prompt", 0.3]);
    expect(k1).not.toBe(k2);
    await setCached(k1, "result");
    expect(await getCached(k1)).toBe("result");
    expect(await getCached(k2)).toBeNull();
  });

  it("gate returns 429 when the budget is spent and null otherwise", async () => {
    expect(await aiFairShareGate("pro-1")).toBeNull();
    await recordTokens("u7", AI_PLAN_LIMITS.free.tokensPerHour);
    const res = await aiFairShareGate("u7");
    expect(res?.status).toBe(429);
    expect(await aiFairShareGate(undefined)).toBeNull();
  });
});
