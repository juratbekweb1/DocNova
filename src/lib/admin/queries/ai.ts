import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { DateRange } from "@/lib/admin/date-range";
import { fillDays, type DailyPoint, type Section } from "@/lib/admin/queries/dashboard";

/**
 * Gemini usage, reliability and cost for SUPER_ADMIN, from AIUsage rows only.
 *
 * Cost is AIUsage.estimatedCostUsd as trackAIUsage() writes it: one flat rate for every model
 * (AI_COST_FORMULA below). Token counts are recorded per request, so they are exact as far as the
 * callers report them; the dollar figure is an estimate and the page says so.
 */

export const AI_COST_FORMULA = { inputPerMillionUsd: 0.075, outputPerMillionUsd: 0.3 } as const;

async function section<T>(name: string, load: () => Promise<T>): Promise<Section<T>> {
  try {
    return { ok: true, data: await load() };
  } catch (error) {
    console.error(`[ADMIN_AI_${name}]`, error instanceof Error ? error.message : error);
    return { ok: false };
  }
}

export interface UsageBucket {
  key: string;
  requests: number;
  success: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

export interface AiOverview {
  requests: { current: number; previous: number };
  costUsd: { current: number; previous: number };
  success: number;
  /** FAILED, RATE_LIMITED, QUOTA_EXCEEDED, REFUNDED and anything else that is not SUCCESS. */
  statusCounts: Array<{ status: string; count: number }>;
  inputTokens: number;
  outputTokens: number;
  costPerSuccessUsd: number;
  latency: { p50: number | null; p95: number | null };
}

export interface AiBreakdowns {
  byModel: Array<UsageBucket & { p95Ms: number | null }>;
  byFeature: UsageBucket[];
  byPlan: UsageBucket[];
  errorCodes: Array<{ code: string; count: number }>;
  topUsers: Array<{
    id: string;
    name: string;
    email: string | null;
    requests: number;
    costUsd: number;
  }>;
}

export interface AiSeries {
  requests: DailyPoint[];
  costUsd: DailyPoint[];
  failed: DailyPoint[];
}

export interface AiBudget {
  /** Spend since the server's local midnight: the same window checkAiLimit() uses. */
  todayCostUsd: number;
  dailyBudgetUsd: number;
  emergencyBudgetUsd: number;
}

export interface AiData {
  overview: Section<AiOverview>;
  breakdowns: Section<AiBreakdowns>;
  series: Section<AiSeries>;
  budget: Section<AiBudget>;
}

type GroupRow = {
  status: string;
  _count: { _all: number };
  _sum: {
    inputTokens: number | null;
    outputTokens: number | null;
    estimatedCostUsd: number | null;
  };
};

/** Folds groupBy([key, "status"]) rows into one bucket per key, most expensive first. */
export function foldBuckets<K extends string>(
  rows: Array<GroupRow & Record<K, string | null>>,
  key: K
): UsageBucket[] {
  const buckets = new Map<string, UsageBucket>();
  for (const row of rows) {
    const name = row[key] || "—";
    const b = buckets.get(name) ?? {
      key: name,
      requests: 0,
      success: 0,
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0,
    };
    b.requests += row._count._all;
    if (row.status.toUpperCase() === "SUCCESS") b.success += row._count._all;
    b.inputTokens += row._sum.inputTokens ?? 0;
    b.outputTokens += row._sum.outputTokens ?? 0;
    b.costUsd += row._sum.estimatedCostUsd ?? 0;
    buckets.set(name, b);
  }
  return [...buckets.values()].sort((a, b) => b.costUsd - a.costUsd || b.requests - a.requests);
}

const SUMS = { inputTokens: true, outputTokens: true, estimatedCostUsd: true } as const;

function bounds(range: DateRange) {
  return {
    start: Prisma.sql`CAST(${range.start.toISOString()} AS timestamp)`,
    end: Prisma.sql`CAST(${range.end.toISOString()} AS timestamp)`,
  };
}

type LatencyRow = { model: string | null; p50: number | null; p95: number | null };

async function loadLatency(range: DateRange): Promise<LatencyRow[]> {
  const { start, end } = bounds(range);
  // GROUPING SETS: one row per model plus a total row with model NULL (model itself is NOT NULL).
  return prisma.$queryRaw<LatencyRow[]>`
    SELECT "model",
           percentile_cont(0.5) WITHIN GROUP (ORDER BY "requestDurationMs")::float8 AS p50,
           percentile_cont(0.95) WITHIN GROUP (ORDER BY "requestDurationMs")::float8 AS p95
    FROM "public"."AIUsage"
    WHERE "status" = 'SUCCESS' AND "requestDurationMs" > 0
      AND "createdAt" >= ${start} AND "createdAt" < ${end}
    GROUP BY GROUPING SETS (("model"), ())`;
}

async function loadAll(range: DateRange) {
  const createdAt = { gte: range.start, lt: range.end };
  const [byModel, byFeature, byPlan, previous, latency] = await Promise.all([
    prisma.aIUsage.groupBy({
      by: ["model", "status"],
      where: { createdAt },
      _count: { _all: true },
      _sum: SUMS,
    }),
    prisma.aIUsage.groupBy({
      by: ["feature", "status"],
      where: { createdAt },
      _count: { _all: true },
      _sum: SUMS,
    }),
    prisma.aIUsage.groupBy({
      by: ["plan", "status"],
      where: { createdAt },
      _count: { _all: true },
      _sum: SUMS,
    }),
    prisma.aIUsage.aggregate({
      where: { createdAt: { gte: range.previousStart, lt: range.start } },
      _count: { _all: true },
      _sum: { estimatedCostUsd: true },
    }),
    // Latency is a nice-to-have: without it the counts and costs still stand.
    loadLatency(range).catch((error: unknown) => {
      console.error("[ADMIN_AI_LATENCY]", error instanceof Error ? error.message : error);
      return [] as LatencyRow[];
    }),
  ]);
  return { byModel, byFeature, byPlan, previous, latency };
}

function buildOverview(data: Awaited<ReturnType<typeof loadAll>>): AiOverview {
  const models = foldBuckets(data.byModel, "model");
  const statuses = new Map<string, number>();
  for (const row of data.byModel) {
    const status = row.status.toUpperCase();
    statuses.set(status, (statuses.get(status) ?? 0) + row._count._all);
  }
  const total = (pick: (b: UsageBucket) => number) => models.reduce((s, b) => s + pick(b), 0);
  const success = statuses.get("SUCCESS") ?? 0;
  const cost = total((b) => b.costUsd);
  const overall = data.latency.find((r) => r.model === null);

  return {
    requests: { current: total((b) => b.requests), previous: data.previous._count._all },
    costUsd: { current: cost, previous: data.previous._sum.estimatedCostUsd ?? 0 },
    success,
    statusCounts: [...statuses.entries()]
      .filter(([status]) => status !== "SUCCESS")
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count),
    inputTokens: total((b) => b.inputTokens),
    outputTokens: total((b) => b.outputTokens),
    costPerSuccessUsd: success > 0 ? cost / success : 0,
    latency: { p50: overall?.p50 ?? null, p95: overall?.p95 ?? null },
  };
}

async function loadTop(range: DateRange) {
  const createdAt = { gte: range.start, lt: range.end };
  const [errors, users] = await Promise.all([
    prisma.aIUsage.groupBy({
      by: ["errorCode"],
      where: { createdAt, status: { not: "SUCCESS" }, errorCode: { not: null } },
      _count: { errorCode: true },
      orderBy: { _count: { errorCode: "desc" } },
      take: 8,
    }),
    prisma.aIUsage.groupBy({
      by: ["userId"],
      where: { createdAt, userId: { not: null } },
      _count: { userId: true },
      _sum: { estimatedCostUsd: true },
      orderBy: { _sum: { estimatedCostUsd: "desc" } },
      take: 10,
    }),
  ]);

  const ids = users.map((u) => u.userId).filter((id): id is string => Boolean(id));
  const people = ids.length
    ? await prisma.user.findMany({
        where: { id: { in: ids } },
        select: { id: true, name: true, displayName: true, email: true },
      })
    : [];
  const byId = new Map(people.map((p) => [p.id, p]));

  return {
    errorCodes: errors.map((e) => ({ code: e.errorCode ?? "—", count: e._count.errorCode })),
    topUsers: users.flatMap((u) => {
      if (!u.userId) return [];
      const person = byId.get(u.userId);
      return [
        {
          id: u.userId,
          name: person?.displayName || person?.name || "—",
          email: person?.email ?? null,
          requests: u._count.userId,
          costUsd: u._sum.estimatedCostUsd ?? 0,
        },
      ];
    }),
  };
}

async function loadSeries(range: DateRange): Promise<AiSeries> {
  const { start, end } = bounds(range);
  const rows = await prisma.$queryRaw<
    Array<{ day: string; requests: bigint; failed: bigint; cost: number | null }>
  >`
    SELECT to_char("createdAt" + interval '5 hours', 'YYYY-MM-DD') AS day,
           COUNT(*)::bigint AS requests,
           COUNT(*) FILTER (WHERE "status" <> 'SUCCESS')::bigint AS failed,
           COALESCE(SUM("estimatedCostUsd"), 0)::float8 AS cost
    FROM "public"."AIUsage"
    WHERE "createdAt" >= ${start} AND "createdAt" < ${end}
    GROUP BY 1`;
  return {
    requests: fillDays(
      range.days,
      rows.map((r) => ({ day: r.day, value: r.requests }))
    ),
    costUsd: fillDays(
      range.days,
      rows.map((r) => ({ day: r.day, value: r.cost }))
    ),
    failed: fillDays(
      range.days,
      rows.map((r) => ({ day: r.day, value: r.failed }))
    ),
  };
}

function budgetFromEnv(name: string, fallback: number): number {
  const value = parseFloat(process.env[name] || "");
  return Number.isFinite(value) ? value : fallback;
}

async function loadBudget(now: Date): Promise<AiBudget> {
  const since = new Date(now);
  since.setHours(0, 0, 0, 0);
  const agg = await prisma.aIUsage.aggregate({
    where: { createdAt: { gte: since } },
    _sum: { estimatedCostUsd: true },
  });
  return {
    todayCostUsd: agg._sum.estimatedCostUsd ?? 0,
    dailyBudgetUsd: budgetFromEnv("AI_DAILY_BUDGET_USD", 10),
    emergencyBudgetUsd: budgetFromEnv("AI_EMERGENCY_BUDGET_USD", 500),
  };
}

export async function getAiData(range: DateRange, now: Date = new Date()): Promise<AiData> {
  const all = loadAll(range);
  // One set of groupBy queries feeds both sections; each still fails on its own.
  const [overview, breakdowns, series, budget] = await Promise.all([
    section("OVERVIEW", async () => buildOverview(await all)),
    section("BREAKDOWNS", async () => {
      const [data, top] = await Promise.all([all, loadTop(range)]);
      const p95 = new Map(data.latency.filter((r) => r.model).map((r) => [r.model, r.p95]));
      return {
        byModel: foldBuckets(data.byModel, "model").map((b) => ({
          ...b,
          p95Ms: p95.get(b.key) ?? null,
        })),
        byFeature: foldBuckets(data.byFeature, "feature"),
        byPlan: foldBuckets(data.byPlan, "plan"),
        ...top,
      };
    }),
    section("SERIES", () => loadSeries(range)),
    section("BUDGET", () => loadBudget(now)),
  ]);
  return { overview, breakdowns, series, budget };
}
