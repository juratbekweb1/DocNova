import { Prisma, SubscriptionTier, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PAID_TRANSACTION_STATUSES } from "@/lib/billing/payment-status";

/**
 * User Management reads for SUPER_ADMIN. Selects are whitelists: password hashes, 2FA secrets,
 * link tokens and OAuth tokens are never read here, so they can never reach a page.
 */

export const USERS_PAGE_SIZE = 25;
const MAX_PAGE = 10_000;
const MAX_QUERY_LENGTH = 100;

export const USER_SORTS = ["new", "old", "seen", "ai"] as const;
export type UserSort = (typeof USER_SORTS)[number];

export interface UserFilters {
  q: string;
  plan: SubscriptionTier | "";
  role: UserRole | "";
  auth: "google" | "password" | "";
  telegram: "yes" | "no" | "";
  status: "active" | "deleted";
  sort: UserSort;
  page: number;
}

type Params = Record<string, string | string[] | undefined>;

function one(params: Params, key: string): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function pick<T extends string>(value: string, allowed: readonly T[], fallback: T): T {
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

export function parseUserFilters(params: Params): UserFilters {
  const page = Number(one(params, "page"));
  return {
    q: one(params, "q").slice(0, MAX_QUERY_LENGTH),
    plan: pick(one(params, "plan"), [...Object.values(SubscriptionTier), ""] as const, ""),
    role: pick(one(params, "role"), [...Object.values(UserRole), ""] as const, ""),
    auth: pick(one(params, "auth"), ["google", "password", ""] as const, ""),
    telegram: pick(one(params, "telegram"), ["yes", "no", ""] as const, ""),
    status: pick(one(params, "status"), ["active", "deleted"] as const, "active"),
    sort: pick(one(params, "sort"), USER_SORTS, "new"),
    page: Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1,
  };
}

/** Rebuilds the query string for links, dropping defaults so URLs stay short. */
export function userFiltersToQuery(filters: UserFilters, overrides: Partial<UserFilters> = {}) {
  const merged = { ...filters, ...overrides };
  const query = new URLSearchParams();
  if (merged.q) query.set("q", merged.q);
  if (merged.plan) query.set("plan", merged.plan);
  if (merged.role) query.set("role", merged.role);
  if (merged.auth) query.set("auth", merged.auth);
  if (merged.telegram) query.set("telegram", merged.telegram);
  if (merged.status !== "active") query.set("status", merged.status);
  if (merged.sort !== "new") query.set("sort", merged.sort);
  if (merged.page > 1) query.set("page", String(merged.page));
  const text = query.toString();
  return text ? `?${text}` : "";
}

export function buildUserWhere(filters: UserFilters): Prisma.UserWhereInput {
  const and: Prisma.UserWhereInput[] = [
    { deletedAt: filters.status === "deleted" ? { not: null } : null },
  ];

  if (filters.q) {
    const contains = { contains: filters.q, mode: "insensitive" as const };
    and.push({
      OR: [
        { id: filters.q },
        { email: contains },
        { name: contains },
        { displayName: contains },
        { username: contains },
        { phone: { contains: filters.q } },
        { telegramUsername: contains },
      ],
    });
  }
  if (filters.plan) and.push({ plan: filters.plan });
  if (filters.role) and.push({ role: filters.role });
  if (filters.auth === "google") and.push({ accounts: { some: { provider: "google" } } });
  // Filtering on the hash's presence never reads it.
  if (filters.auth === "password") and.push({ passwordHash: { not: null } });
  if (filters.telegram) and.push({ isTelegramLinked: filters.telegram === "yes" });

  return { AND: and };
}

function orderBy(sort: UserSort): Prisma.UserOrderByWithRelationInput[] {
  switch (sort) {
    case "old":
      return [{ createdAt: "asc" }, { id: "asc" }];
    case "seen":
      return [{ lastSeenAt: { sort: "desc", nulls: "last" } }, { id: "asc" }];
    case "ai":
      return [{ aiusages: { _count: "desc" } }, { id: "asc" }];
    default:
      return [{ createdAt: "desc" }, { id: "asc" }];
  }
}

const listSelect = {
  id: true,
  name: true,
  displayName: true,
  username: true,
  email: true,
  avatar: true,
  image: true,
  role: true,
  plan: true,
  subscriptionEndDate: true,
  createdAt: true,
  lastSeenAt: true,
  isTelegramLinked: true,
  twoFactorEnabled: true,
  lockedUntil: true,
  academicTokens: true,
  deletedAt: true,
  accounts: { select: { provider: true } },
  _count: { select: { documents: true, aiusages: true, transactions: true } },
} satisfies Prisma.UserSelect;

export type UserListRow = Prisma.UserGetPayload<{ select: typeof listSelect }>;

export interface UserListResult {
  rows: UserListRow[];
  total: number;
  page: number;
  pageCount: number;
}

export async function listUsers(filters: UserFilters): Promise<UserListResult> {
  const where = buildUserWhere(filters);
  const total = await prisma.user.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / USERS_PAGE_SIZE));
  const page = Math.min(filters.page, pageCount);
  const rows = await prisma.user.findMany({
    where,
    orderBy: orderBy(filters.sort),
    skip: (page - 1) * USERS_PAGE_SIZE,
    take: USERS_PAGE_SIZE,
    select: listSelect,
  });
  return { rows, total, page, pageCount };
}

export const detailSelect = {
  ...listSelect,
  phone: true,
  country: true,
  language: true,
  timezone: true,
  emailVerified: true,
  lastLoginAt: true,
  failedLoginAttempts: true,
  telegramUsername: true,
  paymentStatus: true,
  aiUsageCount: true,
  dailyAiCount: true,
  apiLimit: { select: { count: true, pdfCount: true, cvCount: true, ieltsCount: true } },
} satisfies Prisma.UserSelect;

export type UserDetailProfile = Prisma.UserGetPayload<{ select: typeof detailSelect }>;

export interface UserDetail {
  profile: UserDetailProfile;
  ai: {
    allTime: { requests: number; tokens: number; costUsd: number };
    last30Days: { requests: number; failed: number; costUsd: number };
    recent: Array<{
      id: string;
      feature: string;
      model: string;
      status: string;
      totalTokens: number | null;
      estimatedCostUsd: number | null;
      createdAt: Date;
    }>;
  };
  payments: {
    paidTotalUzs: number;
    paidCount: number;
    recent: Array<{
      id: string;
      amount: number;
      provider: string;
      status: string;
      itemType: string | null;
      createdAt: Date;
    }>;
  };
  documents: Array<{ id: string; title: string; type: string; status: string; createdAt: Date }>;
  adminHistory: Array<{
    id: string;
    action: string;
    metadata: Prisma.JsonValue;
    createdAt: Date;
    actorName: string;
  }>;
}

export async function getUserDetail(
  userId: string,
  now: Date = new Date()
): Promise<UserDetail | null> {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(userId)) return null;

  const profile = await prisma.user.findUnique({ where: { id: userId }, select: detailSelect });
  if (!profile) return null;

  const since30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const paid = { userId, status: { in: [...PAID_TRANSACTION_STATUSES] } };

  const [aiAll, ai30, ai30Failed, aiRecent, paidAgg, payments, documents, history] =
    await Promise.all([
      prisma.aIUsage.aggregate({
        where: { userId },
        _count: { _all: true },
        _sum: { totalTokens: true, estimatedCostUsd: true },
      }),
      prisma.aIUsage.aggregate({
        where: { userId, createdAt: { gte: since30 } },
        _count: { _all: true },
        _sum: { estimatedCostUsd: true },
      }),
      prisma.aIUsage.count({
        where: { userId, createdAt: { gte: since30 }, status: { not: "SUCCESS" } },
      }),
      prisma.aIUsage.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 15,
        select: {
          id: true,
          feature: true,
          model: true,
          status: true,
          totalTokens: true,
          estimatedCostUsd: true,
          createdAt: true,
        },
      }),
      prisma.transaction.aggregate({ where: paid, _sum: { amount: true }, _count: { _all: true } }),
      prisma.transaction.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 15,
        select: {
          id: true,
          amount: true,
          provider: true,
          status: true,
          itemType: true,
          createdAt: true,
        },
      }),
      prisma.document.findMany({
        where: { userId, deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, title: true, type: true, status: true, createdAt: true },
      }),
      prisma.auditLog.findMany({
        // Page views are logged too, but listing them here would bury the actual changes.
        where: {
          entityType: "User",
          entityId: userId,
          action: { startsWith: "ADMIN_", not: "ADMIN_USER_VIEW" },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          action: true,
          metadata: true,
          createdAt: true,
          user: { select: { name: true, displayName: true, email: true } },
        },
      }),
    ]);

  return {
    profile,
    ai: {
      allTime: {
        requests: aiAll._count._all,
        tokens: aiAll._sum.totalTokens ?? 0,
        costUsd: aiAll._sum.estimatedCostUsd ?? 0,
      },
      last30Days: {
        requests: ai30._count._all,
        failed: ai30Failed,
        costUsd: ai30._sum.estimatedCostUsd ?? 0,
      },
      recent: aiRecent,
    },
    payments: {
      paidTotalUzs: paidAgg._sum.amount ?? 0,
      paidCount: paidAgg._count._all,
      recent: payments,
    },
    documents: documents.map((d) => ({ ...d, type: String(d.type), status: String(d.status) })),
    adminHistory: history.map((h) => ({
      id: h.id,
      action: h.action,
      metadata: h.metadata,
      createdAt: h.createdAt,
      actorName: h.user?.displayName || h.user?.name || h.user?.email || "—",
    })),
  };
}

export interface UserOverview {
  total: number;
  newThisWeek: number;
  paid: number;
  activeToday: number;
  blocked: number;
}

/** Headline counts for the top of the users page. Counts only: no personal data is read. */
export async function getUserOverview(now = new Date()): Promise<UserOverview> {
  const day = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const week = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const [total, newThisWeek, paid, activeToday, blocked] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { deletedAt: null, createdAt: { gte: week } } }),
    prisma.user.count({
      where: {
        deletedAt: null,
        plan: { in: ["PRO", "PREMIUM"] },
        OR: [{ subscriptionEndDate: null }, { subscriptionEndDate: { gt: now } }],
      },
    }),
    prisma.user.count({ where: { deletedAt: null, lastSeenAt: { gte: day } } }),
    prisma.user.count({ where: { deletedAt: null, lockedUntil: { gt: now } } }),
  ]);
  return { total, newThisWeek, paid, activeToday, blocked };
}

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
export const NEW_USERS_DAYS = 7;
export const NEW_USERS_LIMIT = 8;

export interface NewUsers {
  /** Signed up since Tashkent midnight today. */
  today: number;
  /** Signed up in the last NEW_USERS_DAYS days, today included. */
  week: number;
  /** Newest first, at most NEW_USERS_LIMIT. Whitelisted fields only. */
  rows: Array<{
    id: string;
    name: string | null;
    displayName: string | null;
    username: string | null;
    email: string | null;
    plan: SubscriptionTier;
    createdAt: Date;
    isToday: boolean;
  }>;
}

/** UTC instant of the most recent Tashkent midnight at or before `now`. */
export function startOfTashkentToday(now: Date): Date {
  const local = now.getTime() + TASHKENT_OFFSET_MS;
  return new Date(local - (local % DAY_MS) - TASHKENT_OFFSET_MS);
}

/**
 * Who joined recently, so the admin sees new sign-ups without searching. Deleted accounts are
 * left out; the window is today plus the previous days up to NEW_USERS_DAYS.
 */
export async function getNewUsers(now = new Date()): Promise<NewUsers> {
  const todayStart = startOfTashkentToday(now);
  const since = new Date(todayStart.getTime() - (NEW_USERS_DAYS - 1) * DAY_MS);
  const [today, week, rows] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null, createdAt: { gte: todayStart } } }),
    prisma.user.count({ where: { deletedAt: null, createdAt: { gte: since } } }),
    prisma.user.findMany({
      where: { deletedAt: null, createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      take: NEW_USERS_LIMIT,
      select: {
        id: true,
        name: true,
        displayName: true,
        username: true,
        email: true,
        plan: true,
        createdAt: true,
      },
    }),
  ]);
  return {
    today,
    week,
    rows: rows.map((row) => ({ ...row, isToday: row.createdAt >= todayStart })),
  };
}
