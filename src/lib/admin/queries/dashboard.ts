import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PAID_TRANSACTION_STATUSES } from "@/lib/billing/payment-status";
import type { DateRange } from "@/lib/admin/date-range";

/**
 * General Dashboard data for SUPER_ADMIN. Every figure comes from database rows; nothing is
 * estimated here except the AI cost, which is the per-request estimate stored in AIUsage.
 * Each section is loaded on its own so one failing query shows an error card, not a blank page.
 */

export type Section<T> = { ok: true; data: T } | { ok: false };

async function section<T>(name: string, load: () => Promise<T>): Promise<Section<T>> {
  try {
    return { ok: true, data: await load() };
  } catch (error) {
    console.error(`[ADMIN_DASHBOARD_${name}]`, error instanceof Error ? error.message : error);
    return { ok: false };
  }
}

const PAID = [...PAID_TRANSACTION_STATUSES];

export interface Comparison {
  current: number;
  previous: number;
}

export interface DashboardKpis {
  totalUsers: number;
  /** Users on PRO/PREMIUM whose subscription has not ended. Includes plans granted by admins. */
  paidPlanUsers: number;
  newUsers: Comparison;
  /** Users whose last activity falls in the range (only the latest visit is stored). */
  activeUsers: number;
  revenueUzs: Comparison;
  paidPayments: Comparison;
  aiRequests: Comparison;
  aiSuccessful: number;
  aiCostUsd: Comparison;
  documents: Comparison;
}

export interface DailyPoint {
  day: string;
  value: number;
}

export interface DashboardSeries {
  newUsers: DailyPoint[];
  revenueUzs: DailyPoint[];
  aiRequests: DailyPoint[];
  aiCostUsd: DailyPoint[];
}

export interface DashboardBreakdowns {
  revenueByProvider: Array<{ provider: string; totalUzs: number; count: number }>;
  aiByFeature: Array<{ feature: string; requests: number; costUsd: number }>;
  usersByPlan: Array<{ plan: string; count: number }>;
}

export interface RecentSignup {
  id: string;
  name: string;
  email: string | null;
  plan: string;
  createdAt: string;
}

export interface RecentPayment {
  id: string;
  amountUzs: number;
  provider: string;
  itemType: string | null;
  userName: string;
  createdAt: string;
}

export interface DashboardData {
  kpis: Section<DashboardKpis>;
  series: Section<DashboardSeries>;
  breakdowns: Section<DashboardBreakdowns>;
  recentSignups: Section<RecentSignup[]>;
  recentPayments: Section<RecentPayment[]>;
}

const between = (start: Date, end: Date) => ({ gte: start, lt: end });

async function loadKpis(range: DateRange, now: Date): Promise<DashboardKpis> {
  const current = between(range.start, range.end);
  const previous = between(range.previousStart, range.start);

  const userCount = (createdAt: Prisma.DateTimeFilter) =>
    prisma.user.count({ where: { deletedAt: null, createdAt } });
  const revenue = (createdAt: Prisma.DateTimeFilter) =>
    prisma.transaction.aggregate({
      where: { status: { in: PAID }, createdAt },
      _sum: { amount: true },
      _count: { _all: true },
    });
  const ai = (createdAt: Prisma.DateTimeFilter) =>
    prisma.aIUsage.aggregate({
      where: { createdAt },
      _sum: { estimatedCostUsd: true },
      _count: { _all: true },
    });
  const documentCount = (createdAt: Prisma.DateTimeFilter) =>
    prisma.document.count({ where: { deletedAt: null, createdAt } });

  const [
    totalUsers,
    paidPlanUsers,
    newNow,
    newBefore,
    activeUsers,
    revenueNow,
    revenueBefore,
    aiNow,
    aiBefore,
    aiSuccessful,
    docsNow,
    docsBefore,
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.user.count({
      where: {
        deletedAt: null,
        plan: { in: ["PRO", "PREMIUM"] },
        OR: [{ subscriptionEndDate: null }, { subscriptionEndDate: { gt: now } }],
      },
    }),
    userCount(current),
    userCount(previous),
    prisma.user.count({ where: { deletedAt: null, lastSeenAt: current } }),
    revenue(current),
    revenue(previous),
    ai(current),
    ai(previous),
    prisma.aIUsage.count({ where: { createdAt: current, status: "SUCCESS" } }),
    documentCount(current),
    documentCount(previous),
  ]);

  return {
    totalUsers,
    paidPlanUsers,
    newUsers: { current: newNow, previous: newBefore },
    activeUsers,
    revenueUzs: {
      current: revenueNow._sum.amount ?? 0,
      previous: revenueBefore._sum.amount ?? 0,
    },
    paidPayments: { current: revenueNow._count._all, previous: revenueBefore._count._all },
    aiRequests: { current: aiNow._count._all, previous: aiBefore._count._all },
    aiSuccessful,
    aiCostUsd: {
      current: aiNow._sum.estimatedCostUsd ?? 0,
      previous: aiBefore._sum.estimatedCostUsd ?? 0,
    },
    documents: { current: docsNow, previous: docsBefore },
  };
}

interface DailyRow {
  day: string;
  value: number | bigint | null;
}

/**
 * Bucket rows by Tashkent day. Columns are TIMESTAMP(3) holding UTC, so the bounds are cast to
 * timestamp (an input time zone is ignored) and the day shifts the stored value by +5 hours.
 */
function tashkentDaySql(column: Prisma.Sql) {
  return Prisma.sql`to_char(${column} + interval '5 hours', 'YYYY-MM-DD')`;
}

function bounds(range: DateRange) {
  return {
    start: Prisma.sql`CAST(${range.start.toISOString()} AS timestamp)`,
    end: Prisma.sql`CAST(${range.end.toISOString()} AS timestamp)`,
  };
}

/** Fills days with no rows with 0, so a quiet day shows as 0 instead of being skipped. */
export function fillDays(days: string[], rows: DailyRow[]): DailyPoint[] {
  const byDay = new Map(rows.map((r) => [r.day, Number(r.value ?? 0)]));
  return days.map((day) => ({ day, value: byDay.get(day) ?? 0 }));
}

async function loadSeries(range: DateRange): Promise<DashboardSeries> {
  const { start, end } = bounds(range);
  const day = tashkentDaySql(Prisma.sql`"createdAt"`);
  const paidList = Prisma.join(PAID);

  const [users, revenue, ai] = await Promise.all([
    prisma.$queryRaw<DailyRow[]>`
      SELECT ${day} AS day, COUNT(*)::bigint AS value
      FROM "public"."User"
      WHERE "deletedAt" IS NULL AND "createdAt" >= ${start} AND "createdAt" < ${end}
      GROUP BY 1`,
    prisma.$queryRaw<DailyRow[]>`
      SELECT ${day} AS day, COALESCE(SUM("amount"), 0)::float8 AS value
      FROM "public"."Transaction"
      WHERE "status" IN (${paidList}) AND "createdAt" >= ${start} AND "createdAt" < ${end}
      GROUP BY 1`,
    prisma.$queryRaw<Array<{ day: string; requests: bigint; cost: number | null }>>`
      SELECT ${day} AS day, COUNT(*)::bigint AS requests,
             COALESCE(SUM("estimatedCostUsd"), 0)::float8 AS cost
      FROM "public"."AIUsage"
      WHERE "createdAt" >= ${start} AND "createdAt" < ${end}
      GROUP BY 1`,
  ]);

  return {
    newUsers: fillDays(range.days, users),
    revenueUzs: fillDays(range.days, revenue),
    aiRequests: fillDays(
      range.days,
      ai.map((r) => ({ day: r.day, value: r.requests }))
    ),
    aiCostUsd: fillDays(
      range.days,
      ai.map((r) => ({ day: r.day, value: r.cost }))
    ),
  };
}

async function loadBreakdowns(range: DateRange): Promise<DashboardBreakdowns> {
  const createdAt = between(range.start, range.end);
  const [providers, features, plans] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["provider"],
      where: { status: { in: PAID }, createdAt },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.aIUsage.groupBy({
      by: ["feature"],
      where: { createdAt },
      _sum: { estimatedCostUsd: true },
      _count: { _all: true },
    }),
    prisma.user.groupBy({
      by: ["plan"],
      where: { deletedAt: null },
      _count: { _all: true },
    }),
  ]);

  return {
    revenueByProvider: providers
      .map((p) => ({
        provider: (p.provider || "OTHER").toUpperCase(),
        totalUzs: p._sum.amount ?? 0,
        count: p._count._all,
      }))
      .sort((a, b) => b.totalUzs - a.totalUzs),
    aiByFeature: features
      .map((f) => ({
        feature: f.feature,
        requests: f._count._all,
        costUsd: f._sum.estimatedCostUsd ?? 0,
      }))
      .sort((a, b) => b.requests - a.requests),
    usersByPlan: ["FREE", "PRO", "PREMIUM"].map((plan) => ({
      plan,
      count: plans.find((p) => p.plan === plan)?._count._all ?? 0,
    })),
  };
}

async function loadRecentSignups(): Promise<RecentSignup[]> {
  const rows = await prisma.user.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
    take: 6,
    select: {
      id: true,
      name: true,
      displayName: true,
      email: true,
      plan: true,
      createdAt: true,
    },
  });
  return rows.map((u) => ({
    id: u.id,
    name: u.displayName || u.name || "—",
    email: u.email,
    plan: u.plan,
    createdAt: u.createdAt.toISOString(),
  }));
}

async function loadRecentPayments(): Promise<RecentPayment[]> {
  const rows = await prisma.transaction.findMany({
    where: { status: { in: PAID } },
    orderBy: { createdAt: "desc" },
    take: 6,
    select: {
      id: true,
      amount: true,
      provider: true,
      itemType: true,
      createdAt: true,
      user: { select: { name: true, displayName: true } },
    },
  });
  return rows.map((t) => ({
    id: t.id,
    amountUzs: t.amount,
    provider: (t.provider || "OTHER").toUpperCase(),
    itemType: t.itemType,
    userName: t.user?.displayName || t.user?.name || "—",
    createdAt: t.createdAt.toISOString(),
  }));
}

export async function getDashboardData(
  range: DateRange,
  now: Date = new Date()
): Promise<DashboardData> {
  const [kpis, series, breakdowns, recentSignups, recentPayments] = await Promise.all([
    section("KPIS", () => loadKpis(range, now)),
    section("SERIES", () => loadSeries(range)),
    section("BREAKDOWNS", () => loadBreakdowns(range)),
    section("RECENT_SIGNUPS", loadRecentSignups),
    section("RECENT_PAYMENTS", loadRecentPayments),
  ]);
  return { kpis, series, breakdowns, recentSignups, recentPayments };
}
