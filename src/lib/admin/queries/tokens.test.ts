// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const { db } = vi.hoisted(() => ({
  db: {
    user: { aggregate: vi.fn(), groupBy: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    transaction: { findMany: vi.fn() },
    aIUsage: { groupBy: vi.fn() },
    auditLog: { findMany: vi.fn() },
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { balanceBucket, getTokenData, summariseSales } from "./tokens";
import { parseDateRange } from "@/lib/admin/date-range";
import {
  ACADEMIC_TOKEN_PACKS,
  calcCustomTokenPrice,
  tokensForPackAmount,
} from "@/lib/billing/token-packs";

const NOW = new Date("2026-12-03T10:00:00Z");
const range = parseDateRange({ range: "7d" }, NOW);
const inRange = new Date("2026-12-02T08:00:00Z");

beforeEach(() => {
  vi.clearAllMocks();
  db.user.aggregate.mockResolvedValue({ _sum: { academicTokens: 120 } });
  db.user.groupBy.mockResolvedValue([
    { academicTokens: 0, _count: { _all: 40 } },
    { academicTokens: 3, _count: { _all: 25 } },
    { academicTokens: 8, _count: { _all: 2 } },
    { academicTokens: 60, _count: { _all: 1 } },
  ]);
  db.user.findMany.mockResolvedValue([
    { id: "u1", name: "Ali", displayName: null, email: "a@x.uz", academicTokens: 60 },
  ]);
  db.user.count.mockResolvedValue(9);
  db.transaction.findMany.mockResolvedValue([]);
  db.aIUsage.groupBy.mockResolvedValue([]);
  db.auditLog.findMany.mockResolvedValue([]);
});

describe("tokensForPackAmount", () => {
  it("matches every fixed pack and the custom price table", () => {
    for (const pack of ACADEMIC_TOKEN_PACKS)
      expect(tokensForPackAmount(pack.amountUzs)).toBe(pack.tokens);
    expect(tokensForPackAmount(calcCustomTokenPrice(7))).toBe(7);
    expect(tokensForPackAmount(50_000)).toBe(15); // legacy pack
    expect(tokensForPackAmount(1234)).toBeNull();
  });
});

describe("balanceBucket", () => {
  it.each([
    [0, "0"],
    [-1, "0"],
    [2, "1–2"],
    [3, "3"],
    [10, "4–10"],
    [50, "11–50"],
    [51, "51+"],
  ])("%i → %s", (tokens, bucket) => {
    expect(balanceBucket(tokens)).toBe(bucket);
  });
});

describe("summariseSales", () => {
  it("counts tokens by the fulfilment rules and keeps unknown amounts out of the token count", () => {
    const result = summariseSales(
      [
        { userId: "u1", amount: 19_000, createdAt: inRange },
        { userId: "u1", amount: 5_000, createdAt: inRange },
        { userId: "u2", amount: 999, createdAt: inRange },
      ],
      range.days
    );
    expect(result.tokens).toBe(6);
    expect(result.revenue).toBe(24_999);
    expect(result.resolvedRevenue).toBe(24_000);
    expect(result.unresolved).toBe(1);
    expect(result.buyers).toBe(2);
    expect(result.byPackSize[0]).toEqual({ tokens: 5, orders: 1, revenueUzs: 19_000 });
    expect(result.daily.find((d) => d.day === "2026-12-02")?.value).toBe(6);
    expect(result.daily).toHaveLength(range.days.length);
  });
});

describe("getTokenData", () => {
  it("reports balances, sales, usage and admin adjustments from recorded rows", async () => {
    db.transaction.findMany
      .mockResolvedValueOnce([{ userId: "u1", amount: 35_000, createdAt: inRange }])
      .mockResolvedValueOnce([{ userId: "u2", amount: 12_000, createdAt: inRange }]);
    db.aIUsage.groupBy.mockResolvedValue([
      { plan: "FREE", status: "SUCCESS", _count: { _all: 11 } },
      { plan: "PRO", status: "SUCCESS", _count: { _all: 4 } },
      { plan: "FREE", status: "REFUNDED", _count: { _all: 2 } },
      { plan: "FREE", status: "FAILED", _count: { _all: 1 } },
    ]);
    db.auditLog.findMany.mockResolvedValue([
      {
        id: "a1",
        createdAt: inRange,
        entityId: "u1",
        metadata: { delta: 5, reason: "bonus" },
        user: { email: "sa@x.uz" },
      },
      {
        id: "a2",
        createdAt: inRange,
        entityId: "u2",
        metadata: { delta: -2, reason: "fix" },
        user: null,
      },
    ]);

    const data = await getTokenData(range);

    expect(data.balances).toEqual({
      ok: true,
      data: expect.objectContaining({ inCirculation: 120, holders: 28, empty: 40 }),
    });
    if (!data.balances.ok || !data.sales.ok || !data.usage.ok || !data.adjustments.ok) {
      throw new Error("a section failed");
    }
    expect(data.balances.data.distribution).toContainEqual({ bucket: "51+", users: 1 });

    expect(data.sales.data.tokens).toEqual({ current: 10, previous: 3 });
    expect(data.sales.data.avgPriceUzs).toBe(3_500);
    const salesWhere = db.transaction.findMany.mock.calls[0][0].where;
    expect(salesWhere).toMatchObject({ itemType: "TOKEN_PACK" });

    expect(data.usage.data).toMatchObject({ freeSuccess: 11, refunded: 2, failed: 1, newUsers: 9 });
    expect(db.aIUsage.groupBy.mock.calls[0][0].where.feature.in).toContain("COURSEWORK");

    expect(data.adjustments.data).toMatchObject({ added: 5, removed: 2 });
    expect(data.adjustments.data.recent[0]).toMatchObject({ delta: 5, actorEmail: "sa@x.uz" });
  });

  it("isolates a failing section", async () => {
    db.auditLog.findMany.mockRejectedValue(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const data = await getTokenData(range);
    expect(data.adjustments.ok).toBe(false);
    expect(data.balances.ok).toBe(true);
  });
});
