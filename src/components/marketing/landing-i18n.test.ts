import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { PLAN_LIMITS } from "@/lib/limits";
import { landingCopy } from "./landing-i18n";

const number = (line: string) => Number(line.match(/\d+/)?.[0]);

describe("plan lists on the pricing and checkout pages", () => {
  it.each(Object.entries(landingCopy))("%s promises exactly what the code allows", (_, copy) => {
    for (const [lines, plan] of [
      [copy.pricing.free, PLAN_LIMITS.FREE],
      [copy.pricing.pro, PLAN_LIMITS.PRO],
      [copy.pricing.premium, PLAN_LIMITS.PREMIUM],
    ] as const) {
      expect(lines.slice(0, 6).map(number)).toEqual([
        plan.coursework,
        plan.presentation,
        plan.mock_test,
        plan.rewrite,
        plan.chat,
        plan.resume_analysis,
      ]);
    }
  });
});
