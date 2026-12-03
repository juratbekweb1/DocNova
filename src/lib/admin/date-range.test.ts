import { describe, it, expect } from "vitest";
import { parseDateRange, tashkentDay } from "./date-range";

// 2026-12-03 21:30 UTC is already 2026-12-04 02:30 in Tashkent.
const NOW = new Date("2026-12-03T21:30:00Z");

describe("parseDateRange", () => {
  it("uses Tashkent days, not UTC days", () => {
    expect(tashkentDay(NOW)).toBe("2026-12-04");
    const range = parseDateRange({ range: "today" }, NOW);
    expect(range.from).toBe("2026-12-04");
    expect(range.start.toISOString()).toBe("2026-12-03T19:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-12-04T19:00:00.000Z");
    expect(range.days).toEqual(["2026-12-04"]);
  });

  it("defaults to the last 30 days including today", () => {
    const range = parseDateRange({}, NOW);
    expect(range.preset).toBe("30d");
    expect(range.days).toHaveLength(30);
    expect(range.days[0]).toBe("2026-11-05");
    expect(range.days.at(-1)).toBe("2026-12-04");
  });

  it("gives a previous period of the same length right before the range", () => {
    const range = parseDateRange({ range: "7d" }, NOW);
    const length = range.end.getTime() - range.start.getTime();
    expect(range.start.getTime() - range.previousStart.getTime()).toBe(length);
  });

  it("accepts a valid custom range", () => {
    const range = parseDateRange({ from: "2026-11-01", to: "2026-11-30" }, NOW);
    expect(range.preset).toBe("custom");
    expect(range.days).toHaveLength(30);
  });

  it.each<[Record<string, string>, string]>([
    [{ from: "2026-11-30", to: "2026-11-01" }, "from after to"],
    [{ from: "2026-02-30", to: "2026-03-01" }, "impossible date"],
    [{ from: "2026-12-01", to: "2026-12-10" }, "end in the future"],
    [{ from: "2024-01-01", to: "2026-12-01" }, "longer than a year"],
    [{ from: "'; DROP TABLE", to: "2026-12-01" }, "garbage"],
    [{ range: "9999d" }, "unknown preset"],
  ])("falls back to 30 days for %o (%s)", (params) => {
    expect(parseDateRange(params, NOW).preset).toBe("30d");
  });
});
