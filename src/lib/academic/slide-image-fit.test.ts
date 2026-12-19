import { describe, expect, it } from "vitest";
import { containRect, needsContain } from "./slide-image-client";

describe("slide picture fit", () => {
  it("keeps ordinary photos filling the box", () => {
    expect(needsContain(1600, 1200, 3.4, 2.55)).toBe(false); // 4:3 into 4:3
    expect(needsContain(1920, 1080, 4, 2.6)).toBe(false); // 16:9 into ~3:2, ~13% cut
  });

  it("shows a wide table whole instead of cutting its row names", () => {
    expect(needsContain(1400, 820, 2.2, 2.55)).toBe(true);
    const r = containRect(1400, 820, 220, 255);
    expect(r.dw).toBeCloseTo(220);
    expect(r.dx).toBe(0);
    expect(r.dy).toBeGreaterThan(0);
  });
});
