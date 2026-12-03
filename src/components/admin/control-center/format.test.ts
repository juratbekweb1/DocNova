import { describe, it, expect } from "vitest";
import { computeDelta, formatCompact, formatDateTime, formatInt, formatUsd } from "./format";

describe("control center formatting", () => {
  it("groups thousands with spaces", () => {
    expect(formatInt(1234567)).toBe("1 234 567");
    expect(formatInt(-1500)).toBe("-1 500");
    expect(formatInt(0)).toBe("0");
  });

  it("shortens large axis values", () => {
    expect(formatCompact(1_200_000)).toBe("1,2 mln");
    expect(formatCompact(45_000)).toBe("45 ming");
    expect(formatCompact(900)).toBe("900");
  });

  it("formats tiny USD costs honestly", () => {
    expect(formatUsd(0)).toBe("$0");
    expect(formatUsd(0.004)).toBe("<$0.01");
    expect(formatUsd(3.456)).toBe("$3.46");
  });

  it("shows times in Tashkent", () => {
    expect(formatDateTime("2026-12-03T21:30:00.000Z")).toBe("4-dek, 02:30");
  });

  it("describes period-over-period change", () => {
    expect(computeDelta(0, 0)).toEqual({ kind: "none" });
    expect(computeDelta(5, 0)).toEqual({ kind: "new" });
    expect(computeDelta(150, 100)).toMatchObject({ kind: "change", direction: "up", percent: 50 });
    expect(computeDelta(50, 100)).toMatchObject({ kind: "change", direction: "down" });
    expect(computeDelta(1001, 1000)).toMatchObject({ direction: "flat" });
  });
});
