import { describe, expect, it } from "vitest";
import { generateAcademicPages } from "./route";

const base = {
  subject: "Iqtisodiyot",
  topic: "Raqamli to'lov tizimlarining O'zbekistonda rivojlanishi",
  year: "2026",
  language: "uz" as const,
};

describe("generateAcademicPages", () => {
  it.each(["5", "8"])(
    "keeps every chapter, the conclusion and references for a %s-page work",
    (pageCount) => {
      const text = generateAcademicPages({ ...base, pageCount })
        .map((p) => p.content)
        .join("\n");
      expect(text).toContain("III BOB");
      expect(text).toMatch(/XULOSA/);
      expect(text).toMatch(/ADABIYOT/);
    }
  );

  it("still fills a long work up to the requested page count", () => {
    expect(generateAcademicPages({ ...base, pageCount: "30" }).length).toBeGreaterThanOrEqual(30);
  });
});
