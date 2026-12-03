// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const { db } = vi.hoisted(() => ({
  db: {
    user: { count: vi.fn(), groupBy: vi.fn(), findMany: vi.fn() },
    transaction: { aggregate: vi.fn(), groupBy: vi.fn(), findMany: vi.fn() },
    aIUsage: { aggregate: vi.fn(), count: vi.fn(), groupBy: vi.fn() },
    document: { count: vi.fn() },
    $queryRaw: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { fillDays, getDashboardData } from "./dashboard";
import { parseDateRange } from "@/lib/admin/date-range";

const NOW = new Date("2026-12-03T10:00:00Z");
const range = parseDateRange({ range: "7d" }, NOW);

beforeEach(() => {
  vi.clearAllMocks();
  db.user.count.mockResolvedValue(3);
  db.user.groupBy.mockResolvedValue([
    { plan: "FREE", _count: { _all: 10 } },
    { plan: "PREMIUM", _count: { _all: 2 } },
  ]);
  db.user.findMany.mockResolvedValue([]);
  db.transaction.aggregate.mockResolvedValue({ _sum: { amount: 78000 }, _count: { _all: 2 } });
  db.transaction.groupBy.mockResolvedValue([
    { provider: "click", _sum: { amount: 39000 }, _count: { _all: 1 } },
    { provider: "payme", _sum: { amount: 69000 }, _count: { _all: 1 } },
  ]);
  db.transaction.findMany.mockResolvedValue([]);
  db.aIUsage.aggregate.mockResolvedValue({ _sum: { estimatedCostUsd: null }, _count: { _all: 0 } });
  db.aIUsage.count.mockResolvedValue(0);
  db.aIUsage.groupBy.mockResolvedValue([]);
  db.document.count.mockResolvedValue(1);
  db.$queryRaw.mockResolvedValue([]);
});

describe("fillDays", () => {
  it("keeps every day of the range, with 0 for days without rows", () => {
    expect(
      fillDays(
        ["2026-12-01", "2026-12-02", "2026-12-03"],
        [{ day: "2026-12-02", value: BigInt(4) }]
      )
    ).toEqual([
      { day: "2026-12-01", value: 0 },
      { day: "2026-12-02", value: 4 },
      { day: "2026-12-03", value: 0 },
    ]);
  });
});

describe("getDashboardData", () => {
  it("counts only paid transactions as revenue", async () => {
    await getDashboardData(range, NOW);
    const where = db.transaction.aggregate.mock.calls[0][0].where;
    expect(where.status.in).toEqual(expect.arrayContaining(["PAID", "COMPLETED"]));
    expect(where.status.in).not.toContain("PENDING");
  });

  it("reports missing AI cost as 0, not as an invented value", async () => {
    const data = await getDashboardData(range, NOW);
    expect(data.kpis.ok && data.kpis.data.aiCostUsd).toEqual({ current: 0, previous: 0 });
  });

  it("sorts providers by revenue and always lists the three plans", async () => {
    const data = await getDashboardData(range, NOW);
    if (!data.breakdowns.ok) throw new Error("breakdowns failed");
    expect(data.breakdowns.data.revenueByProvider.map((p) => p.provider)).toEqual([
      "PAYME",
      "CLICK",
    ]);
    expect(data.breakdowns.data.usersByPlan).toEqual([
      { plan: "FREE", count: 10 },
      { plan: "PRO", count: 0 },
      { plan: "PREMIUM", count: 2 },
    ]);
  });

  it("fills a 7-day series even when the database returns no rows", async () => {
    const data = await getDashboardData(range, NOW);
    if (!data.series.ok) throw new Error("series failed");
    expect(data.series.data.newUsers).toHaveLength(7);
    expect(data.series.data.newUsers.every((p) => p.value === 0)).toBe(true);
  });

  it("isolates a failing query to its own section", async () => {
    db.$queryRaw.mockRejectedValue(new Error("timeout"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const data = await getDashboardData(range, NOW);
    expect(data.series.ok).toBe(false);
    expect(data.kpis.ok).toBe(true);
    expect(data.breakdowns.ok).toBe(true);
    spy.mockRestore();
  });

  it("never selects password or secret fields for the recent signups list", async () => {
    await getDashboardData(range, NOW);
    const select = db.user.findMany.mock.calls[0][0].select;
    expect(Object.keys(select)).not.toEqual(
      expect.arrayContaining(["passwordHash", "twoFactorSecret", "telegramLinkToken"])
    );
    expect(select.passwordHash).toBeUndefined();
  });
});
