// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const { db } = vi.hoisted(() => ({
  db: {
    user: { count: vi.fn(), findMany: vi.fn() },
    transaction: { aggregate: vi.fn(), groupBy: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    $queryRaw: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: db }));

import {
  buildTransactionWhere,
  csvCell,
  getFinanceData,
  listTransactions,
  monthlyValueIfActive,
  parseTransactionFilters,
  statusGroup,
  transactionsToCsv,
  type TransactionRow,
} from "./finance";
import { parseDateRange } from "@/lib/admin/date-range";

const NOW = new Date("2026-12-03T10:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const range = parseDateRange({ range: "30d" }, NOW);
const daysAgo = (n: number) => new Date(NOW.getTime() - n * DAY);

beforeEach(() => {
  vi.clearAllMocks();
  db.transaction.aggregate.mockResolvedValue({ _sum: { amount: 108000 }, _count: { _all: 2 } });
  db.transaction.groupBy.mockResolvedValue([]);
  db.transaction.findMany.mockResolvedValue([]);
  db.transaction.count.mockResolvedValue(0);
  db.user.findMany.mockResolvedValue([]);
  db.user.count.mockResolvedValue(0);
  db.$queryRaw.mockResolvedValue([]);
});

describe("statusGroup", () => {
  it.each([
    ["PAID", "PAID"],
    ["COMPLETED", "PAID"],
    ["success", "PAID"],
    ["pending", "PENDING"],
    ["CANCELLED", "CANCELED"],
    ["failed", "FAILED"],
    ["REFUNDED", "OTHER"],
  ])("%s → %s", (status, group) => {
    expect(statusGroup(status)).toBe(group);
  });
});

describe("monthlyValueIfActive", () => {
  it("counts a monthly payment for 30 days", () => {
    expect(monthlyValueIfActive(39000, daysAgo(10), NOW)).toBe(39000);
    expect(monthlyValueIfActive(39000, daysAgo(31), NOW)).toBeNull();
  });

  it("spreads a yearly payment over 12 months for 365 days", () => {
    expect(monthlyValueIfActive(374000, daysAgo(200), NOW)).toBeCloseTo(374000 / 12);
    expect(monthlyValueIfActive(374000, daysAgo(366), NOW)).toBeNull();
  });
});

describe("getFinanceData", () => {
  it("builds MRR from payments still covering today, one subscription per user", async () => {
    db.transaction.findMany.mockResolvedValue([
      { userId: "u1", amount: 39000, createdAt: daysAgo(5) },
      { userId: "u1", amount: 39000, createdAt: daysAgo(40) }, // expired, same user
      { userId: "u2", amount: 662000, createdAt: daysAgo(100) }, // yearly premium
      { userId: "u3", amount: 69000, createdAt: daysAgo(45) }, // expired
    ]);
    db.user.findMany.mockImplementation(async (args: { take?: number }) =>
      args.take
        ? []
        : [
            { id: "u1", plan: "PRO" },
            { id: "u2", plan: "PREMIUM" },
            { id: "u9", plan: "PREMIUM" }, // admin grant, no payment
          ]
    );

    const { subscriptions } = await getFinanceData(range, NOW);
    expect(subscriptions.ok).toBe(true);
    if (!subscriptions.ok) return;
    expect(subscriptions.data.mrrUzs).toBeCloseTo(39000 + 662000 / 12);
    expect(subscriptions.data.payingSubscribers).toBe(2);
    expect(subscriptions.data.unpaidActivePlans).toBe(1);
    expect(subscriptions.data.activePaidPlans).toEqual({ PRO: 1, PREMIUM: 2 });

    const paymentQuery = db.transaction.findMany.mock.calls[0][0];
    expect(paymentQuery.where.OR).toEqual([{ itemType: "SUBSCRIPTION" }, { itemType: null }]);
  });

  it("summarises revenue, statuses and providers", async () => {
    db.transaction.groupBy.mockImplementation(async (args: { by: string[] }) => {
      if (args.by[0] === "userId") return [{ userId: "u1" }, { userId: "u2" }];
      if (args.by[0] === "status")
        return [
          { status: "PAID", _count: { _all: 2 } },
          { status: "pending", _count: { _all: 3 } },
        ];
      if (args.by[0] === "provider")
        return [
          { provider: "click", _sum: { amount: 39000 }, _count: { _all: 1 } },
          { provider: "payme", _sum: { amount: 69000 }, _count: { _all: 1 } },
        ];
      return [{ itemType: null, _sum: { amount: 108000 }, _count: { _all: 2 } }];
    });

    const { revenue } = await getFinanceData(range, NOW);
    expect(revenue.ok).toBe(true);
    if (!revenue.ok) return;
    expect(revenue.data.revenueUzs.current).toBe(108000);
    expect(revenue.data.arppuUzs).toBe(54000);
    expect(revenue.data.statusCounts).toMatchObject({ PAID: 2, PENDING: 3 });
    expect(revenue.data.byProvider[0]).toEqual({ provider: "PAYME", totalUzs: 69000, count: 1 });
    expect(revenue.data.byItemType).toEqual([
      { itemType: "SUBSCRIPTION", totalUzs: 108000, count: 2 },
    ]);
    expect(revenue.data.daily).toHaveLength(range.days.length);
  });

  it("isolates a failing section", async () => {
    db.user.findMany.mockRejectedValue(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const data = await getFinanceData(range, NOW);
    expect(data.subscriptions.ok).toBe(false);
    expect(data.revenue.ok).toBe(true);
  });
});

describe("transaction filters", () => {
  it("keeps only known values", () => {
    expect(
      parseTransactionFilters({
        q: "  ali  ",
        status: "paid",
        provider: "PAYME",
        item: "TOKEN_PACK",
        page: "3",
      })
    ).toEqual({ q: "ali", status: "PAID", provider: "payme", itemType: "TOKEN_PACK", page: 3 });

    expect(
      parseTransactionFilters({ status: "OTHER", provider: "stripe", item: "x", page: "-2" })
    ).toEqual({ q: "", status: "", provider: "", itemType: "", page: 1 });
  });

  it("treats a null itemType as a subscription and searches users", () => {
    const where = buildTransactionWhere(
      { q: "ali", status: "PAID", provider: "", itemType: "SUBSCRIPTION", page: 1 },
      range
    );
    const and = where.AND as Array<Record<string, unknown>>;
    expect(and[0]).toEqual({ createdAt: { gte: range.start, lt: range.end } });
    expect(and).toContainEqual({ OR: [{ itemType: "SUBSCRIPTION" }, { itemType: null }] });
    expect(JSON.stringify(and)).toContain('"email":{"contains":"ali","mode":"insensitive"}');
  });

  it("clamps the page to the last page", async () => {
    db.transaction.count.mockResolvedValue(30);
    const result = await listTransactions(
      { q: "", status: "", provider: "", itemType: "", page: 9 },
      range
    );
    expect(result.page).toBe(2);
    expect(result.pageCount).toBe(2);
    expect(db.transaction.findMany.mock.calls[0][0]).toMatchObject({ skip: 25, take: 25 });
  });
});

describe("CSV export", () => {
  it("defuses formula-looking text but not numbers", () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell("@cmd")).toBe(`"'@cmd"`);
    expect(csvCell(-5)).toBe(`"-5"`);
    expect(csvCell(null)).toBe(`""`);
  });

  it("writes a BOM, a header and one CRLF line per row with only public fields", () => {
    const row = {
      id: "t1",
      amount: 39000,
      provider: "click",
      status: "PAID",
      itemType: null,
      createdAt: new Date("2026-12-01T05:00:00Z"),
      user: { id: "u1", name: "Ali", displayName: null, email: "ali@example.com" },
    } as TransactionRow;
    const csv = transactionsToCsv([row]);
    expect(csv.startsWith("﻿")).toBe(true);
    const lines = csv.slice(1).split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain('"user_email"');
    expect(lines[1]).toBe(
      '"t1","2026-12-01T05:00:00.000Z","39000","click","PAID","","u1","Ali","ali@example.com"'
    );
    expect(csv).not.toMatch(/password|token/i);
  });
});
