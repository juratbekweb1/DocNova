import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import { Redis } from "@upstash/redis";

/**
 * AI fair-share: every user gets an equal, bounded slice of the shared Gemini key.
 *
 *  1. Concurrency  — at most N generations in flight per user (stops one user
 *                    from occupying the shared model capacity with parallel tabs).
 *  2. Token budget — rolling 1-hour token budget per plan (prompt + output tokens).
 *  3. De-duplication — an identical prompt from the same user within 10 minutes
 *                    is served from cache instead of being paid for twice
 *                    (double clicks, page refreshes, retries).
 *
 * Routes opt in with one line after authentication: `enterAiFairShare(userId, plan)`.
 * The context travels with the request (AsyncLocalStorage), so generateGeminiContent
 * enforces it without every call site having to pass the user around.
 * Uses Upstash Redis when configured (shared across serverless instances),
 * otherwise falls back to per-instance memory.
 */

export type AiPlan = "free" | "pro" | "premium" | "admin";

export const AI_PLAN_LIMITS: Record<AiPlan, { concurrent: number; tokensPerHour: number }> = {
  free: { concurrent: 1, tokensPerHour: 60_000 },
  pro: { concurrent: 2, tokensPerHour: 300_000 },
  premium: { concurrent: 3, tokensPerHour: 600_000 },
  admin: { concurrent: 6, tokensPerHour: 5_000_000 },
};

const DEDUPE_TTL_SEC = 600;
const SLOT_TTL_SEC = 180; // safety: a crashed request frees its slot after 3 min
const HOUR_SEC = 3600;

export class AiFairShareError extends Error {
  code: "AI_BUSY" | "AI_BUDGET";
  retryAfterSec: number;
  constructor(code: "AI_BUSY" | "AI_BUDGET", message: string, retryAfterSec: number) {
    super(message);
    this.name = "AiFairShareError";
    this.code = code;
    this.retryAfterSec = retryAfterSec;
  }
}

type Ctx = {
  userId: string;
  plan: AiPlan;
  /** AI calls in flight inside this request (parallel workers share one slot). */
  inflight: number;
  pending?: Promise<() => Promise<void>>;
};
const storage = new AsyncLocalStorage<Ctx>();

let redis: Redis | null = null;
if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  try {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  } catch {
    redis = null;
  }
}

// ---- memory fallback -------------------------------------------------------
const memSlots = new Map<string, number>();
const memTokens = new Map<string, { used: number; resetAt: number }>();
const memCache = new Map<string, { value: string; expiresAt: number }>();

export function normalizePlan(planSlug?: string | null, role?: string | null): AiPlan {
  if (role === "ADMIN" || role === "SUPER_ADMIN") return "admin";
  if (planSlug === "premium") return "premium";
  if (planSlug === "pro") return "pro";
  return "free";
}

/** Bind the current request to a user for every AI call that follows. */
export function enterAiFairShare(userId: string, plan: AiPlan) {
  if (!userId) return;
  storage.enterWith({ userId, plan, inflight: 0 });
}

export function getAiFairShareContext(): Ctx | undefined {
  return storage.getStore();
}

function hourBucket(now = Date.now()) {
  return Math.floor(now / (HOUR_SEC * 1000));
}

/** Reserve one in-flight slot for the user, or throw AI_BUSY. */
export async function acquireUserSlot(ctx: Ctx): Promise<() => Promise<void>> {
  const limit = AI_PLAN_LIMITS[ctx.plan].concurrent;
  const key = `ai:slots:${ctx.userId}`;
  if (redis) {
    try {
      const n = await redis.incr(key);
      await redis.expire(key, SLOT_TTL_SEC);
      if (n > limit) {
        await redis.decr(key);
        throw new AiFairShareError(
          "AI_BUSY",
          "Oldingi so‘rovingiz hali tayyorlanmoqda. U tugagach qayta urinib ko‘ring.",
          15
        );
      }
      return async () => {
        try {
          await redis!.decr(key);
        } catch {
          /* slot expires on its own */
        }
      };
    } catch (err) {
      if (err instanceof AiFairShareError) throw err;
      // Redis unavailable: fall through to memory
    }
  }
  const current = memSlots.get(key) ?? 0;
  if (current >= limit) {
    throw new AiFairShareError(
      "AI_BUSY",
      "Oldingi so‘rovingiz hali tayyorlanmoqda. U tugagach qayta urinib ko‘ring.",
      15
    );
  }
  memSlots.set(key, current + 1);
  return async () => {
    const v = (memSlots.get(key) ?? 1) - 1;
    if (v <= 0) memSlots.delete(key);
    else memSlots.set(key, v);
  };
}

/** Throw AI_BUDGET if the user's hourly token budget is spent. */
export async function assertTokenBudget(ctx: Ctx, now = Date.now()): Promise<void> {
  const { tokensPerHour } = AI_PLAN_LIMITS[ctx.plan];
  const used = await getTokensUsed(ctx.userId, now);
  if (used >= tokensPerHour) {
    const secondsLeft = HOUR_SEC - Math.floor((now / 1000) % HOUR_SEC);
    throw new AiFairShareError(
      "AI_BUDGET",
      `Soatlik AI limitingiz tugadi. ${Math.ceil(secondsLeft / 60)} daqiqadan so‘ng qayta urinib ko‘ring yoki tarifingizni oshiring.`,
      secondsLeft
    );
  }
}

export async function getTokensUsed(userId: string, now = Date.now()): Promise<number> {
  const key = `ai:tok:${userId}:${hourBucket(now)}`;
  if (redis) {
    try {
      return Number((await redis.get<number>(key)) ?? 0);
    } catch {
      /* memory fallback */
    }
  }
  const rec = memTokens.get(key);
  if (!rec || rec.resetAt < now) return 0;
  return rec.used;
}

export async function recordTokens(userId: string, tokens: number, now = Date.now()) {
  if (!userId || !Number.isFinite(tokens) || tokens <= 0) return;
  const key = `ai:tok:${userId}:${hourBucket(now)}`;
  if (redis) {
    try {
      await redis.incrby(key, Math.round(tokens));
      await redis.expire(key, HOUR_SEC + 60);
      return;
    } catch {
      /* memory fallback */
    }
  }
  const rec = memTokens.get(key);
  const resetAt = (hourBucket(now) + 1) * HOUR_SEC * 1000;
  memTokens.set(key, { used: (rec?.used ?? 0) + Math.round(tokens), resetAt });
}

export function dedupeKey(userId: string, parts: unknown[]): string {
  const h = createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 32);
  return `ai:dedupe:${userId}:${h}`;
}

export async function getCached(key: string, now = Date.now()): Promise<string | null> {
  if (redis) {
    try {
      return (await redis.get<string>(key)) ?? null;
    } catch {
      /* memory fallback */
    }
  }
  const rec = memCache.get(key);
  if (!rec) return null;
  if (rec.expiresAt < now) {
    memCache.delete(key);
    return null;
  }
  return rec.value;
}

export async function setCached(key: string, value: string, now = Date.now()) {
  if (redis) {
    try {
      await redis.set(key, value, { ex: DEDUPE_TTL_SEC });
      return;
    } catch {
      /* memory fallback */
    }
  }
  if (memCache.size > 500) {
    const first = memCache.keys().next().value;
    if (first) memCache.delete(first);
  }
  memCache.set(key, { value, expiresAt: now + DEDUPE_TTL_SEC * 1000 });
}

/** Test helper. */
export function __resetFairShareMemory() {
  memSlots.clear();
  memTokens.clear();
  memCache.clear();
}

/**
 * One slot per request: the first AI call of a request reserves the user's slot,
 * parallel calls inside the same request reuse it, and the last one to finish
 * frees it.
 */
export async function enterRequestSlot(ctx: Ctx): Promise<void> {
  ctx.inflight += 1;
  if (ctx.inflight === 1) ctx.pending = acquireUserSlot(ctx);
  try {
    await ctx.pending;
  } catch (err) {
    ctx.inflight -= 1;
    if (ctx.inflight === 0) ctx.pending = undefined;
    throw err;
  }
}

export async function leaveRequestSlot(ctx: Ctx): Promise<void> {
  ctx.inflight -= 1;
  if (ctx.inflight === 0 && ctx.pending) {
    const pending = ctx.pending;
    ctx.pending = undefined;
    const release = await pending;
    await release();
  }
}

/** Non-blocking look at the user's free slots (preflight only). */
async function slotsInUse(userId: string): Promise<number> {
  const key = `ai:slots:${userId}`;
  if (redis) {
    try {
      return Number((await redis.get<number>(key)) ?? 0);
    } catch {
      /* memory fallback */
    }
  }
  return memSlots.get(key) ?? 0;
}

/**
 * Route gate: bind the request to the user and refuse up front (429) when the
 * user is already generating at full concurrency or has spent the hourly budget.
 * Returns null when the request may proceed.
 */
export async function aiFairShareGate(
  userId: string | undefined | null,
  role?: string | null
): Promise<Response | null> {
  if (!userId) return null;
  // Never let a slow database stall generation: fall back to the middle tier.
  let planSlug: string | undefined;
  try {
    const { getUserSubscription } = await import("@/lib/billing/subscription");
    planSlug = await Promise.race([
      getUserSubscription(userId).then((sub) => sub.planSlug),
      new Promise<string>((resolve) => setTimeout(() => resolve("pro"), 2000)),
    ]);
  } catch {
    planSlug = "pro";
  }
  const plan = normalizePlan(planSlug, role);
  enterAiFairShare(userId, plan);
  try {
    await assertTokenBudget({ userId, plan, inflight: 0 });
    if ((await slotsInUse(userId)) >= AI_PLAN_LIMITS[plan].concurrent) {
      throw new AiFairShareError(
        "AI_BUSY",
        "Oldingi so‘rovingiz hali tayyorlanmoqda. U tugagach qayta urinib ko‘ring.",
        15
      );
    }
  } catch (err) {
    if (err instanceof AiFairShareError) {
      return new Response(JSON.stringify({ error: err.message, code: err.code }), {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": String(err.retryAfterSec) },
      });
    }
    throw err;
  }
  return null;
}
