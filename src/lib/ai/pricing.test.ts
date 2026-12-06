import { describe, expect, it } from "vitest";
import { estimateGeminiCostUsd } from "./pricing";

const DEC_2026 = new Date("2026-12-07T00:00:00Z");
const JAN_2027 = new Date("2027-01-01T00:00:00Z");

describe("estimateGeminiCostUsd", () => {
  it("prices 3.5 Flash-Lite at $0.30 / $2.50 per million tokens", () => {
    expect(estimateGeminiCostUsd("gemini-3.5-flash-lite", 1_000_000, 1_000_000, DEC_2026)).toBe(
      2.8
    );
  });

  it("doubles the 3.8 Flash price from 2027-01-01", () => {
    expect(estimateGeminiCostUsd("gemini-3.8-flash", 1_000_000, 1_000_000, DEC_2026)).toBe(4.5);
    expect(estimateGeminiCostUsd("gemini-3.8-flash", 1_000_000, 1_000_000, JAN_2027)).toBe(9);
  });

  it("bills gemini-3.5-flash at the Flash price it is routed to", () => {
    expect(estimateGeminiCostUsd("gemini-3.5-flash", 0, 1_000_000, DEC_2026)).toBe(3.75);
  });

  it("falls back to the primary model's price for an unknown model", () => {
    expect(estimateGeminiCostUsd("gemini-flash", 1_000_000, 0, DEC_2026)).toBe(0.3);
  });
});
