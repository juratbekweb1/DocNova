import { prisma } from "@/lib/prisma";
import { PAID_TRANSACTION_STATUSES } from "@/lib/billing/payment-status";
import { tokensForPackAmount } from "@/lib/billing/token-packs";
import { tashkentDay, type DateRange } from "@/lib/admin/date-range";
import { fillDays, type DailyPoint, type Section } from "@/lib/admin/queries/dashboard";

/**
 * Academic token economy for SUPER_ADMIN.
 *
 * There is no token ledger: a user's balance lives in User.academicTokens and changes in place.
 * So every figure here comes from what is recorded: balances (now), TOKEN_PACK payments (bought),
 * academic AIUsage rows (generations that can spend a token) and ADMIN_TOKEN_ADJUST audit rows
 * (manual changes). Spending is not recorded per token, and the page says so.
 */

const PAID = [...PAID_TRANSACTION_STATUSES];

/** AIUsage features counted against the coursework limit, as in deductUserAiCredit(). */
export const ACADEMIC_FEATURES = [
  "COURSEWORK",
  "REFERAT",
  "REFERAT_EXTENDED",
  "BMI_DIPLOM",
  "EXAM_PREP",
  "ACADEMIC_GENERATION",
];

/** Upper bound on TOKEN_PACK rows read for one range; a range past it is flagged as partial. */
export const SALES_ROW_LIMIT = 20_000;

async function section<T>(name: string, load: () => Promise<T>): Promise<Section<T>> {
  try {
    return { ok: true, data: await load() };
  } catch (error) {
    console.error(`[ADMIN_TOKENS_${name}]`, error instanceof Error ? error.message : error);
    return { ok: false };
  }
}

export const BALANCE_BUCKETS = ["0", "1–2", "3", "4–10", "11–50", "51+"] as const;
export type BalanceBucket = (typeof BALANCE_BUCKETS)[number];

export function balanceBucket(tokens: number): BalanceBucket {
  if (tokens <= 0) return "0";
  if (tokens <= 2) return "1–2";
  if (tokens === 3) return "3";
  if (tokens <= 10) return "4–10";
  if (tokens <= 50) return "11–50";
  return "51+";
}

export interface TokenBalances {
  inCirculation: number;
  holders: number;
  empty: number;
  distribution: Array<{ bucket: BalanceBucket; users: number }>;
  topHolders: Array<{ id: string; name: string; email: string | null; tokens: number }>;
}

export interface TokenSales {
  tokens: { current: number; previous: number };
  revenueUzs: { current: number; previous: number };
  orders: number;
  buyers: number;
  /** Average price actually paid per token in the range. */
  avgPriceUzs: number;
  /** Payments whose amount matches no pack or custom price: counted in revenue, not in tokens. */
  unresolved: number;
  partial: boolean;
  byPackSize: Array<{ tokens: number; orders: number; revenueUzs: number }>;
  daily: DailyPoint[];
}

export interface TokenUsage {
  /** Successful academic generations by plan at the time of the request. */
  successByPlan: Array<{ plan: string; count: number }>;
  /** On FREE every successful academic generation spends one token. */
  freeSuccess: number;
  refunded: number;
  failed: number;
  newUsers: number;
}

export interface TokenAdjustment {
  id: string;
  createdAt: string;
  userId: string;
  delta: number;
  reason: string;
  actorEmail: string | null;
}

export interface TokenAdjustments {
  added: number;
  removed: number;
  recent: TokenAdjustment[];
}

export interface TokenData {
  balances: Section<TokenBalances>;
  sales: Section<TokenSales>;
  usage: Section<TokenUsage>;
  adjustments: Section<TokenAdjustments>;
}

async function loadBalances(): Promise<TokenBalances> {
  const active = { deletedAt: null };
  const [sum, groups, top] = await Promise.all([
    prisma.user.aggregate({ where: active, _sum: { academicTokens: true } }),
    prisma.user.groupBy({ by: ["academicTokens"], where: active, _count: { _all: true } }),
    prisma.user.findMany({
      where: { ...active, academicTokens: { gt: 0 } },
      orderBy: [{ academicTokens: "desc" }, { id: "asc" }],
      take: 10,
      select: { id: true, name: true, displayName: true, email: true, academicTokens: true },
    }),
  ]);

  const counts = new Map<BalanceBucket, number>(BALANCE_BUCKETS.map((b) => [b, 0]));
  let holders = 0;
  let empty = 0;
  for (const g of groups) {
    const users = g._count._all;
    counts.set(
      balanceBucket(g.academicTokens),
      (counts.get(balanceBucket(g.academicTokens)) ?? 0) + users
    );
    if (g.academicTokens > 0) holders += users;
    else empty += users;
  }

  return {
    inCirculation: sum._sum.academicTokens ?? 0,
    holders,
    empty,
    distribution: BALANCE_BUCKETS.map((bucket) => ({ bucket, users: counts.get(bucket) ?? 0 })),
    topHolders: top.map((u) => ({
      id: u.id,
      name: u.displayName || u.name || "—",
      email: u.email,
      tokens: u.academicTokens,
    })),
  };
}

type PackRow = { userId: string; amount: number; createdAt: Date };

export function summariseSales(rows: PackRow[], days: string[]) {
  let tokens = 0;
  let revenue = 0;
  let unresolved = 0;
  let resolvedRevenue = 0;
  const buyers = new Set<string>();
  const bySize = new Map<number, { orders: number; revenueUzs: number }>();
  const perDay = new Map<string, number>();

  for (const row of rows) {
    revenue += row.amount;
    buyers.add(row.userId);
    const count = tokensForPackAmount(row.amount);
    if (count === null) {
      unresolved++;
      continue;
    }
    tokens += count;
    resolvedRevenue += row.amount;
    const size = bySize.get(count) ?? { orders: 0, revenueUzs: 0 };
    size.orders++;
    size.revenueUzs += row.amount;
    bySize.set(count, size);
    const day = tashkentDay(row.createdAt);
    perDay.set(day, (perDay.get(day) ?? 0) + count);
  }

  return {
    tokens,
    revenue,
    resolvedRevenue,
    unresolved,
    buyers: buyers.size,
    byPackSize: [...bySize.entries()]
      .map(([size, v]) => ({ tokens: size, ...v }))
      .sort((a, b) => b.revenueUzs - a.revenueUzs),
    daily: fillDays(
      days,
      [...perDay.entries()].map(([day, value]) => ({ day, value }))
    ),
  };
}

async function loadSales(range: DateRange): Promise<TokenSales> {
  const base = { status: { in: PAID }, itemType: "TOKEN_PACK" };
  const select = { userId: true, amount: true, createdAt: true };
  const [current, previous] = await Promise.all([
    prisma.transaction.findMany({
      where: { ...base, createdAt: { gte: range.start, lt: range.end } },
      select,
      take: SALES_ROW_LIMIT,
    }),
    prisma.transaction.findMany({
      where: { ...base, createdAt: { gte: range.previousStart, lt: range.start } },
      select,
      take: SALES_ROW_LIMIT,
    }),
  ]);

  const now = summariseSales(current, range.days);
  const before = summariseSales(previous, []);
  return {
    tokens: { current: now.tokens, previous: before.tokens },
    revenueUzs: { current: now.revenue, previous: before.revenue },
    orders: current.length,
    buyers: now.buyers,
    avgPriceUzs: now.tokens > 0 ? now.resolvedRevenue / now.tokens : 0,
    unresolved: now.unresolved,
    partial: current.length >= SALES_ROW_LIMIT || previous.length >= SALES_ROW_LIMIT,
    byPackSize: now.byPackSize,
    daily: now.daily,
  };
}

async function loadUsage(range: DateRange): Promise<TokenUsage> {
  const inRange = { createdAt: { gte: range.start, lt: range.end } };
  const [groups, newUsers] = await Promise.all([
    prisma.aIUsage.groupBy({
      by: ["plan", "status"],
      where: { ...inRange, feature: { in: ACADEMIC_FEATURES } },
      _count: { _all: true },
    }),
    prisma.user.count({ where: inRange }),
  ]);

  const success = new Map<string, number>();
  let refunded = 0;
  let failed = 0;
  for (const g of groups) {
    const status = g.status.toUpperCase();
    const n = g._count._all;
    if (status === "SUCCESS") {
      const plan = (g.plan || "FREE").toUpperCase();
      success.set(plan, (success.get(plan) ?? 0) + n);
    } else if (status === "REFUNDED") refunded += n;
    else failed += n;
  }

  return {
    successByPlan: [...success.entries()]
      .map(([plan, count]) => ({ plan, count }))
      .sort((a, b) => b.count - a.count),
    freeSuccess: success.get("FREE") ?? 0,
    refunded,
    failed,
    newUsers,
  };
}

async function loadAdjustments(range: DateRange): Promise<TokenAdjustments> {
  const rows = await prisma.auditLog.findMany({
    where: { action: "ADMIN_TOKEN_ADJUST", createdAt: { gte: range.start, lt: range.end } },
    orderBy: { createdAt: "desc" },
    take: 500,
    select: {
      id: true,
      createdAt: true,
      entityId: true,
      metadata: true,
      user: { select: { email: true } },
    },
  });

  let added = 0;
  let removed = 0;
  const recent: TokenAdjustment[] = [];
  for (const row of rows) {
    const m = (row.metadata ?? {}) as Record<string, unknown>;
    const delta = typeof m.delta === "number" ? m.delta : 0;
    if (delta > 0) added += delta;
    else removed -= delta;
    if (recent.length < 15) {
      recent.push({
        id: row.id,
        createdAt: row.createdAt.toISOString(),
        userId: row.entityId,
        delta,
        reason: typeof m.reason === "string" ? m.reason : "",
        actorEmail: row.user?.email ?? null,
      });
    }
  }
  return { added, removed, recent };
}

export async function getTokenData(range: DateRange): Promise<TokenData> {
  const [balances, sales, usage, adjustments] = await Promise.all([
    section("BALANCES", loadBalances),
    section("SALES", () => loadSales(range)),
    section("USAGE", () => loadUsage(range)),
    section("ADJUSTMENTS", () => loadAdjustments(range)),
  ]);
  return { balances, sales, usage, adjustments };
}
