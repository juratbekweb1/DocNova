import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PAID_TRANSACTION_STATUSES, isPaidTransactionStatus } from "@/lib/billing/payment-status";
import { resolvePlanFromAmount } from "@/lib/billing/provider";
import type { DateRange } from "@/lib/admin/date-range";
import { fillDays, type DailyPoint, type Section } from "@/lib/admin/queries/dashboard";

/**
 * Revenue, payments and subscriptions for SUPER_ADMIN, from Transaction and User rows only.
 *
 * MRR is computed from real payments: a monthly subscription paid in the last 30 days counts its
 * amount, a yearly one paid in the last 365 days counts 1/12. Monthly vs yearly comes from the
 * amount, using the same resolvePlanFromAmount() that fulfils the payment.
 */

const PAID = [...PAID_TRANSACTION_STATUSES];
const DAY_MS = 24 * 60 * 60 * 1000;

async function section<T>(name: string, load: () => Promise<T>): Promise<Section<T>> {
  try {
    return { ok: true, data: await load() };
  } catch (error) {
    console.error(`[ADMIN_FINANCE_${name}]`, error instanceof Error ? error.message : error);
    return { ok: false };
  }
}

export type StatusGroup = "PAID" | "PENDING" | "CANCELED" | "FAILED" | "OTHER";

export function statusGroup(status: string): StatusGroup {
  if (isPaidTransactionStatus(status)) return "PAID";
  const upper = status.toUpperCase();
  if (upper === "PENDING") return "PENDING";
  if (upper === "CANCELED" || upper === "CANCELLED") return "CANCELED";
  if (upper === "FAILED") return "FAILED";
  return "OTHER";
}

export interface RevenueOverview {
  revenueUzs: { current: number; previous: number };
  paidCount: { current: number; previous: number };
  payingUsers: number;
  /** Revenue per paying user in the range. */
  arppuUzs: number;
  /** Transactions created in the range, by outcome. Shows how many checkouts end in a payment. */
  statusCounts: Record<StatusGroup, number>;
  byProvider: Array<{ provider: string; totalUzs: number; count: number }>;
  byItemType: Array<{ itemType: string; totalUzs: number; count: number }>;
  daily: DailyPoint[];
}

export interface SubscriptionOverview {
  mrrUzs: number;
  /** Users with a subscription payment that still covers today. */
  payingSubscribers: number;
  /** Users on PRO/PREMIUM with a running end date but no payment covering today (admin grants, older data). */
  unpaidActivePlans: number;
  activePaidPlans: { PRO: number; PREMIUM: number };
  expiringSoon: Array<{
    id: string;
    name: string;
    email: string | null;
    plan: string;
    subscriptionEndDate: string;
  }>;
  expiredInRange: number;
}

export interface FinanceData {
  revenue: Section<RevenueOverview>;
  subscriptions: Section<SubscriptionOverview>;
}

async function loadRevenue(range: DateRange): Promise<RevenueOverview> {
  const current = { gte: range.start, lt: range.end };
  const previous = { gte: range.previousStart, lt: range.start };
  const paidNow = { status: { in: PAID }, createdAt: current };

  const start = Prisma.sql`CAST(${range.start.toISOString()} AS timestamp)`;
  const end = Prisma.sql`CAST(${range.end.toISOString()} AS timestamp)`;

  const [now, before, payers, statuses, providers, items, daily] = await Promise.all([
    prisma.transaction.aggregate({
      where: paidNow,
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.aggregate({
      where: { status: { in: PAID }, createdAt: previous },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.groupBy({ by: ["userId"], where: paidNow }),
    prisma.transaction.groupBy({
      by: ["status"],
      where: { createdAt: current },
      _count: { _all: true },
    }),
    prisma.transaction.groupBy({
      by: ["provider"],
      where: paidNow,
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.groupBy({
      by: ["itemType"],
      where: paidNow,
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.$queryRaw<Array<{ day: string; value: number | null }>>`
      SELECT to_char("createdAt" + interval '5 hours', 'YYYY-MM-DD') AS day,
             COALESCE(SUM("amount"), 0)::float8 AS value
      FROM "public"."Transaction"
      WHERE "status" IN (${Prisma.join(PAID)}) AND "createdAt" >= ${start} AND "createdAt" < ${end}
      GROUP BY 1`,
  ]);

  const statusCounts: Record<StatusGroup, number> = {
    PAID: 0,
    PENDING: 0,
    CANCELED: 0,
    FAILED: 0,
    OTHER: 0,
  };
  for (const s of statuses) statusCounts[statusGroup(s.status)] += s._count._all;

  const revenue = now._sum.amount ?? 0;
  return {
    revenueUzs: { current: revenue, previous: before._sum.amount ?? 0 },
    paidCount: { current: now._count._all, previous: before._count._all },
    payingUsers: payers.length,
    arppuUzs: payers.length > 0 ? revenue / payers.length : 0,
    statusCounts,
    byProvider: providers
      .map((p) => ({
        provider: (p.provider || "OTHER").toUpperCase(),
        totalUzs: p._sum.amount ?? 0,
        count: p._count._all,
      }))
      .sort((a, b) => b.totalUzs - a.totalUzs),
    byItemType: items
      .map((i) => ({
        itemType: i.itemType ?? "SUBSCRIPTION",
        totalUzs: i._sum.amount ?? 0,
        count: i._count._all,
      }))
      .sort((a, b) => b.totalUzs - a.totalUzs),
    daily: fillDays(range.days, daily),
  };
}

/** Monthly value of one subscription payment, or null when it no longer covers `now`. */
export function monthlyValueIfActive(amount: number, paidAt: Date, now: Date): number | null {
  const { durationDays } = resolvePlanFromAmount(amount);
  if (now.getTime() - paidAt.getTime() > durationDays * DAY_MS) return null;
  return durationDays >= 365 ? amount / 12 : amount;
}

async function loadSubscriptions(range: DateRange, now: Date): Promise<SubscriptionOverview> {
  const yearAgo = new Date(now.getTime() - 366 * DAY_MS);
  const weekAhead = new Date(now.getTime() + 7 * DAY_MS);
  const activePlan = {
    deletedAt: null,
    plan: { in: ["PRO", "PREMIUM"] as Array<"PRO" | "PREMIUM"> },
    subscriptionEndDate: { gt: now },
  };

  const [payments, activeUsers, expiring, expiredInRange] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        status: { in: PAID },
        // Rows from before itemType existed have it null and were subscriptions.
        OR: [{ itemType: "SUBSCRIPTION" }, { itemType: null }],
        createdAt: { gte: yearAgo, lte: now },
      },
      select: { userId: true, amount: true, createdAt: true },
    }),
    prisma.user.findMany({ where: activePlan, select: { id: true, plan: true } }),
    prisma.user.findMany({
      where: { ...activePlan, subscriptionEndDate: { gt: now, lte: weekAhead } },
      orderBy: { subscriptionEndDate: "asc" },
      take: 10,
      select: {
        id: true,
        name: true,
        displayName: true,
        email: true,
        plan: true,
        subscriptionEndDate: true,
      },
    }),
    prisma.user.count({
      where: {
        deletedAt: null,
        subscriptionEndDate: { gte: range.start, lt: range.end < now ? range.end : now },
      },
    }),
  ]);

  // One subscription per user: the payment with the highest monthly value that still covers today.
  const coverage = new Map<string, number>();
  for (const p of payments) {
    const monthly = monthlyValueIfActive(p.amount, p.createdAt, now);
    if (monthly !== null && monthly > (coverage.get(p.userId) ?? 0))
      coverage.set(p.userId, monthly);
  }

  const activePaidPlans = { PRO: 0, PREMIUM: 0 };
  let unpaidActivePlans = 0;
  for (const u of activeUsers) {
    if (u.plan === "PRO" || u.plan === "PREMIUM") activePaidPlans[u.plan]++;
    if (!coverage.has(u.id)) unpaidActivePlans++;
  }

  return {
    mrrUzs: [...coverage.values()].reduce((sum, v) => sum + v, 0),
    payingSubscribers: coverage.size,
    unpaidActivePlans,
    activePaidPlans,
    expiringSoon: expiring.map((u) => ({
      id: u.id,
      name: u.displayName || u.name || "—",
      email: u.email,
      plan: u.plan,
      subscriptionEndDate: (u.subscriptionEndDate as Date).toISOString(),
    })),
    expiredInRange,
  };
}

export async function getFinanceData(
  range: DateRange,
  now: Date = new Date()
): Promise<FinanceData> {
  const [revenue, subscriptions] = await Promise.all([
    section("REVENUE", () => loadRevenue(range)),
    section("SUBSCRIPTIONS", () => loadSubscriptions(range, now)),
  ]);
  return { revenue, subscriptions };
}

// ---------------------------------------------------------------------------------------------
// Transactions table
// ---------------------------------------------------------------------------------------------

export const TRANSACTIONS_PAGE_SIZE = 25;
export const EXPORT_ROW_LIMIT = 10_000;

export interface TransactionFilters {
  q: string;
  status: StatusGroup | "";
  provider: string;
  itemType: "SUBSCRIPTION" | "TOKEN_PACK" | "";
  page: number;
}

type Params = Record<string, string | string[] | undefined>;

function one(params: Params, key: string): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export function parseTransactionFilters(params: Params): TransactionFilters {
  const status = one(params, "status").toUpperCase();
  const provider = one(params, "provider").toLowerCase();
  const itemType = one(params, "item");
  const page = Number(one(params, "page"));
  return {
    q: one(params, "q").slice(0, 100),
    status: (["PAID", "PENDING", "CANCELED", "FAILED"].includes(status) ? status : "") as
      StatusGroup | "",
    provider: ["payme", "click", "payx"].includes(provider) ? provider : "",
    itemType: itemType === "SUBSCRIPTION" || itemType === "TOKEN_PACK" ? itemType : "",
    page: Number.isInteger(page) && page >= 1 ? Math.min(page, 10_000) : 1,
  };
}

const STATUS_VALUES: Record<Exclude<StatusGroup, "OTHER">, string[]> = {
  PAID,
  PENDING: ["PENDING", "pending"],
  CANCELED: ["CANCELED", "CANCELLED", "canceled", "cancelled"],
  FAILED: ["FAILED", "failed"],
};

export function buildTransactionWhere(
  filters: TransactionFilters,
  range: DateRange
): Prisma.TransactionWhereInput {
  const and: Prisma.TransactionWhereInput[] = [{ createdAt: { gte: range.start, lt: range.end } }];
  if (filters.status && filters.status !== "OTHER") {
    and.push({ status: { in: STATUS_VALUES[filters.status] } });
  }
  if (filters.provider) and.push({ provider: { equals: filters.provider, mode: "insensitive" } });
  if (filters.itemType === "SUBSCRIPTION") {
    // Rows from before itemType existed have it null and were subscriptions.
    and.push({ OR: [{ itemType: "SUBSCRIPTION" }, { itemType: null }] });
  } else if (filters.itemType) {
    and.push({ itemType: filters.itemType });
  }
  if (filters.q) {
    const contains = { contains: filters.q, mode: "insensitive" as const };
    and.push({
      OR: [
        { id: filters.q },
        { userId: filters.q },
        { user: { email: contains } },
        { user: { name: contains } },
        { user: { displayName: contains } },
      ],
    });
  }
  return { AND: and };
}

export const transactionSelect = {
  id: true,
  amount: true,
  provider: true,
  status: true,
  itemType: true,
  createdAt: true,
  user: { select: { id: true, name: true, displayName: true, email: true } },
} satisfies Prisma.TransactionSelect;

export type TransactionRow = Prisma.TransactionGetPayload<{ select: typeof transactionSelect }>;

export async function listTransactions(filters: TransactionFilters, range: DateRange) {
  const where = buildTransactionWhere(filters, range);
  const [total, sum] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.aggregate({ where, _sum: { amount: true } }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / TRANSACTIONS_PAGE_SIZE));
  const page = Math.min(filters.page, pageCount);
  const rows = await prisma.transaction.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    skip: (page - 1) * TRANSACTIONS_PAGE_SIZE,
    take: TRANSACTIONS_PAGE_SIZE,
    select: transactionSelect,
  });
  return { rows, total, sumUzs: sum._sum.amount ?? 0, page, pageCount };
}

export async function exportTransactions(filters: TransactionFilters, range: DateRange) {
  return prisma.transaction.findMany({
    where: buildTransactionWhere(filters, range),
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: EXPORT_ROW_LIMIT,
    select: transactionSelect,
  });
}

/** Spreadsheet-safe CSV cell: quoted, and formula-looking text is defused with a leading quote. */
export function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  // Numbers we write ourselves are safe; user-controlled text (names, emails) is not.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function transactionsToCsv(rows: TransactionRow[]): string {
  const header = [
    "id",
    "created_at_utc",
    "amount_uzs",
    "provider",
    "status",
    "item_type",
    "user_id",
    "user_name",
    "user_email",
  ];
  const lines = rows.map((t) =>
    [
      t.id,
      t.createdAt.toISOString(),
      t.amount,
      t.provider,
      t.status,
      t.itemType ?? "",
      t.user?.id ?? "",
      t.user?.displayName || t.user?.name || "",
      t.user?.email ?? "",
    ]
      .map(csvCell)
      .join(",")
  );
  // BOM so Excel opens Cyrillic/Uzbek names correctly.
  return `﻿${[header.map(csvCell).join(","), ...lines].join("\r\n")}\r\n`;
}
