// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { db } = vi.hoisted(() => ({
  db: {
    aIUsage: { groupBy: vi.fn(), aggregate: vi.fn() },
    user: { findMany: vi.fn() },
    $queryRaw: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { foldBuckets, getAiData } from "./ai";
import { parseDateRange } from "@/lib/admin/date-range";

const NOW = new Date("2026-12-03T10:00:00Z");
const range = parseDateRange({ range: "7d" }, NOW);

const row = <K extends Record<string, string>>(
  key: K,
  status: string,
  count: number,
  input: number,
  output: number,
  cost: number
) => ({
  ...key,
  status,
  _count: { _all: count },
  _sum: { inputTokens: input, outputTokens: output, estimatedCostUsd: cost },
});

const modelRows = [
  row({ model: "gemini-3.1-flash-lite" }, "SUCCESS", 90, 900_000, 300_000, 0.16),
  row({ model: "gemini-3.1-flash-lite" }, "FAILED", 6, 0, 0, 0),
  row({ model: "gemini-1.5-pro" }, "SUCCESS", 4, 40_000, 10_000, 0.006),
  row({ model: "gemini-1.5-pro" }, "RATE_LIMITED", 2, 0, 0, 0),
];

beforeEach(() => {
  vi.clearAllMocks();
  db.aIUsage.groupBy.mockImplementation(async (args: { by: string[] }) => {
    if (args.by[0] === "model") return modelRows;
    if (args.by[0] === "feature")
      return [row({ feature: "COURSEWORK" }, "SUCCESS", 94, 940_000, 310_000, 0.166)];
    if (args.by[0] === "plan") return [row({ plan: "FREE" }, "SUCCESS", 94, 0, 0, 0.166)];
    if (args.by[0] === "errorCode") return [{ errorCode: "TIMEOUT", _count: { errorCode: 5 } }];
    return [{ userId: "u1", _count: { userId: 40 }, _sum: { estimatedCostUsd: 0.07 } }];
  });
  db.aIUsage.aggregate.mockImplementation(async (args: { _count?: unknown }) =>
    args._count
      ? { _count: { _all: 50 }, _sum: { estimatedCostUsd: 0.2 } }
      : { _sum: { estimatedCostUsd: 1.25 } }
  );
  db.user.findMany.mockResolvedValue([
    { id: "u1", name: "Ali", displayName: null, email: "ali@x.uz" },
  ]);
  db.$queryRaw.mockImplementation(async (strings: TemplateStringsArray) =>
    strings.join("").includes("percentile_cont")
      ? [
          { model: "gemini-3.1-flash-lite", p50: 1800, p95: 6400 },
          { model: "gemini-1.5-pro", p50: 4000, p95: 9000 },
          { model: null, p50: 1900, p95: 7000 },
        ]
      : [{ day: "2026-12-02", requests: BigInt(102), failed: BigInt(8), cost: 0.166 }]
  );
});

afterEach(() => {
  delete process.env.AI_DAILY_BUDGET_USD;
});

describe("foldBuckets", () => {
  it("folds statuses into one bucket per key, most expensive first", () => {
    const buckets = foldBuckets(modelRows, "model");
    expect(buckets.map((b) => b.key)).toEqual(["gemini-3.1-flash-lite", "gemini-1.5-pro"]);
    expect(buckets[0]).toEqual({
      key: "gemini-3.1-flash-lite",
      requests: 96,
      success: 90,
      inputTokens: 900_000,
      outputTokens: 300_000,
      costUsd: 0.16,
    });
  });

  it("names an empty key", () => {
    expect(foldBuckets([row({ plan: "" }, "SUCCESS", 1, 0, 0, 0)], "plan")[0].key).toBe("—");
  });
});

describe("getAiData", () => {
  it("summarises usage, reliability, latency and cost from AIUsage rows", async () => {
    process.env.AI_DAILY_BUDGET_USD = "25";
    const data = await getAiData(range, NOW);
    if (!data.overview.ok || !data.breakdowns.ok || !data.series.ok || !data.budget.ok) {
      throw new Error("a section failed");
    }

    expect(data.overview.data.requests).toEqual({ current: 102, previous: 50 });
    expect(data.overview.data.success).toBe(94);
    expect(data.overview.data.costUsd.current).toBeCloseTo(0.166);
    expect(data.overview.data.costPerSuccessUsd).toBeCloseTo(0.166 / 94);
    expect(data.overview.data.statusCounts).toEqual([
      { status: "FAILED", count: 6 },
      { status: "RATE_LIMITED", count: 2 },
    ]);
    expect(data.overview.data.latency).toEqual({ p50: 1900, p95: 7000 });

    expect(data.breakdowns.data.byModel[1]).toMatchObject({ key: "gemini-1.5-pro", p95Ms: 9000 });
    expect(data.breakdowns.data.errorCodes).toEqual([{ code: "TIMEOUT", count: 5 }]);
    expect(data.breakdowns.data.topUsers).toEqual([
      { id: "u1", name: "Ali", email: "ali@x.uz", requests: 40, costUsd: 0.07 },
    ]);

    const point = data.series.data.failed.find((p) => p.day === "2026-12-02");
    expect(point?.value).toBe(8);
    expect(data.series.data.requests).toHaveLength(range.days.length);

    expect(data.budget.data).toEqual({
      todayCostUsd: 1.25,
      dailyBudgetUsd: 25,
      emergencyBudgetUsd: 500,
    });
  });

  it("isolates a failing section", async () => {
    db.$queryRaw.mockRejectedValue(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const data = await getAiData(range, NOW);
    expect(data.series.ok).toBe(false);
    expect(data.budget.ok).toBe(true);
    // Latency also comes from raw SQL; losing it leaves the counts and costs.
    expect(data.overview).toMatchObject({ ok: true, data: { latency: { p50: null, p95: null } } });
  });
});
