// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const { db } = vi.hoisted(() => ({
  db: {
    user: { count: vi.fn(), findMany: vi.fn(), findUnique: vi.fn() },
    aIUsage: { aggregate: vi.fn(), count: vi.fn(), findMany: vi.fn() },
    transaction: { aggregate: vi.fn(), findMany: vi.fn() },
    document: { findMany: vi.fn() },
    auditLog: { findMany: vi.fn() },
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: db }));

import {
  buildUserWhere,
  detailSelect,
  getUserDetail,
  listUsers,
  parseUserFilters,
  userFiltersToQuery,
  USERS_PAGE_SIZE,
} from "./users";

const SECRET_FIELDS = [
  "passwordHash",
  "twoFactorSecret",
  "telegramLinkToken",
  "sessions",
  "backupCodes",
  "emailVerifications",
];

beforeEach(() => vi.clearAllMocks());

describe("parseUserFilters", () => {
  it("keeps only known values and clamps the page", () => {
    const filters = parseUserFilters({
      q: "  ali  ",
      plan: "GOLD",
      role: "ADMIN",
      auth: "google",
      telegram: "maybe",
      status: "deleted",
      sort: "drop table",
      page: "-3",
    });
    expect(filters).toEqual({
      q: "ali",
      plan: "",
      role: "ADMIN",
      auth: "google",
      telegram: "",
      status: "deleted",
      sort: "new",
      page: 1,
    });
  });

  it("caps the search text length", () => {
    expect(parseUserFilters({ q: "x".repeat(500) }).q).toHaveLength(100);
  });

  it("round-trips to a short query string", () => {
    const filters = parseUserFilters({ q: "ali", plan: "PRO", page: "3" });
    expect(userFiltersToQuery(filters)).toBe("?q=ali&plan=PRO&page=3");
    expect(userFiltersToQuery(parseUserFilters({}))).toBe("");
  });
});

describe("buildUserWhere", () => {
  it("hides deleted accounts unless asked for them", () => {
    expect(buildUserWhere(parseUserFilters({})).AND).toContainEqual({ deletedAt: null });
    expect(buildUserWhere(parseUserFilters({ status: "deleted" })).AND).toContainEqual({
      deletedAt: { not: null },
    });
  });

  it("searches case-insensitively across identity fields", () => {
    const where = buildUserWhere(parseUserFilters({ q: "Ali" }));
    const search = (where.AND as Array<{ OR?: unknown[] }>).find((c) => c.OR);
    expect(search?.OR).toContainEqual({ email: { contains: "Ali", mode: "insensitive" } });
    expect(search?.OR).toContainEqual({ id: "Ali" });
  });
});

describe("listUsers", () => {
  it("clamps a page past the end to the last page", async () => {
    db.user.count.mockResolvedValue(30);
    db.user.findMany.mockResolvedValue([]);
    const result = await listUsers(parseUserFilters({ page: "99" }));
    expect(result.page).toBe(2);
    expect(db.user.findMany.mock.calls[0][0]).toMatchObject({
      skip: USERS_PAGE_SIZE,
      take: USERS_PAGE_SIZE,
    });
  });

  it("never selects secrets", async () => {
    db.user.count.mockResolvedValue(0);
    db.user.findMany.mockResolvedValue([]);
    await listUsers(parseUserFilters({}));
    const select = db.user.findMany.mock.calls[0][0].select;
    for (const field of SECRET_FIELDS) expect(select).not.toHaveProperty(field);
  });
});

describe("getUserDetail", () => {
  it("rejects malformed ids without querying", async () => {
    expect(await getUserDetail("../../etc")).toBeNull();
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it("returns null for an unknown user", async () => {
    db.user.findUnique.mockResolvedValue(null);
    expect(await getUserDetail("u404")).toBeNull();
  });

  it("detail select carries no secrets", () => {
    for (const field of SECRET_FIELDS) expect(detailSelect).not.toHaveProperty(field);
  });

  it("assembles totals and keeps page views out of the admin history", async () => {
    db.user.findUnique.mockResolvedValue({ id: "u1" });
    db.aIUsage.aggregate
      .mockResolvedValueOnce({
        _count: { _all: 12 },
        _sum: { totalTokens: 900, estimatedCostUsd: 0.5 },
      })
      .mockResolvedValueOnce({ _count: { _all: 4 }, _sum: { estimatedCostUsd: null } });
    db.aIUsage.count.mockResolvedValue(1);
    db.aIUsage.findMany.mockResolvedValue([]);
    db.transaction.aggregate.mockResolvedValue({ _sum: { amount: 69000 }, _count: { _all: 1 } });
    db.transaction.findMany.mockResolvedValue([]);
    db.document.findMany.mockResolvedValue([]);
    db.auditLog.findMany.mockResolvedValue([]);

    const detail = await getUserDetail("u1", new Date("2026-12-03T00:00:00Z"));
    expect(detail?.ai.allTime).toEqual({ requests: 12, tokens: 900, costUsd: 0.5 });
    expect(detail?.ai.last30Days).toEqual({ requests: 4, failed: 1, costUsd: 0 });
    expect(detail?.payments.paidTotalUzs).toBe(69000);
    expect(db.auditLog.findMany.mock.calls[0][0].where.action).toEqual({
      startsWith: "ADMIN_",
      not: "ADMIN_USER_VIEW",
    });
  });
});
