// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { paidMonthlyRecurringRevenue } from "./telegram-ai-report";

const now = new Date("2026-12-17T12:00:00Z");
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000);

describe("paidMonthlyRecurringRevenue", () => {
  it("is zero when nobody paid, whatever plans admins granted", () => {
    expect(paidMonthlyRecurringRevenue([], now)).toBe(0);
  });

  it("counts active monthly payments and a yearly one as 1/12", () => {
    const mrr = paidMonthlyRecurringRevenue(
      [
        { userId: "a", amount: 39_000, createdAt: daysAgo(5), itemType: "SUBSCRIPTION" },
        { userId: "b", amount: 662_000, createdAt: daysAgo(100), itemType: null },
      ],
      now
    );
    expect(mrr).toBe(39_000 + Math.round(662_000 / 12));
  });

  it("skips expired payments, token packs and a user's second payment", () => {
    const mrr = paidMonthlyRecurringRevenue(
      [
        { userId: "a", amount: 39_000, createdAt: daysAgo(40), itemType: "SUBSCRIPTION" },
        { userId: "b", amount: 15_000, createdAt: daysAgo(1), itemType: "TOKEN_PACK" },
        { userId: "c", amount: 39_000, createdAt: daysAgo(3), itemType: "SUBSCRIPTION" },
        { userId: "c", amount: 69_000, createdAt: daysAgo(2), itemType: "SUBSCRIPTION" },
      ],
      now
    );
    expect(mrr).toBe(69_000);
  });
});
