import { describe, expect, it } from "vitest";
import { joinReferatPages } from "./referat-layout";
import { fitReferatSections, CHAPTER_KEYS, REFERAT_MIN_SECTION_WORDS } from "./section-writer";
import { calculateAcademicVolumeBudget } from "@/lib/academic-content-architect";

describe("joinReferatPages", () => {
  it("breaks pages only before top-level headings and drops plan page numbers", () => {
    const md = joinReferatPages([
      "# REFERAT\n\nMavzu",
      "# REJA\n\n- **KIRISH** ............ 3\n- 1.1. Bir ........ 4",
      "# KIRISH\n\nMatn",
      "# I BOB. Nazariya\n\n## 1.1. Bir\n\nMatn",
      "## 1.2. Ikki\n\nMatn",
      "davomi matni",
      "# XULOSA\n\nMatn",
    ]);
    expect(md.split("\n---\n").length).toBe(5);
    expect(md).toContain("- **KIRISH**\n");
    expect(md).not.toMatch(/\.{4,}\s*\d/);
    expect(md).toContain("Matn\n\n## 1.2. Ikki\n\nMatn\n\ndavomi matni");
  });
});

it("runs chapters on in a compact (short) referat", () => {
  const md = joinReferatPages(
    [
      "# REFERAT",
      "# REJA\n\n- KIRISH",
      "# KIRISH\n\nMatn",
      "# I BOB. Nazariya\n\nMatn",
      "# XULOSA\n\nMatn",
      "# FOYDALANILGAN ADABIYOTLAR\n\n1. Kitob",
    ],
    { compact: true }
  );
  expect(md.split("\n---\n").length).toBe(4);
  expect(md).toContain("Matn\n\n# I BOB. Nazariya");
  expect(md).toContain("---\n\n# FOYDALANILGAN ADABIYOTLAR");
});

describe("fitReferatSections", () => {
  const base = () => {
    const b = calculateAcademicVolumeBudget(5, "COURSEWORK");
    return Object.fromEntries(CHAPTER_KEYS.map((k) => [k, b.sections[k]])) as Parameters<
      typeof fitReferatSections
    >[0];
  };

  it("shrinks a 5-page referat to about five pages of words", () => {
    const fitted = fitReferatSections(base(), 5);
    const total = CHAPTER_KEYS.reduce((s, k) => s + fitted[k].targetWords, 0);
    expect(total).toBeLessThan(1300);
    for (const k of CHAPTER_KEYS)
      expect(fitted[k].minWords).toBeGreaterThanOrEqual(REFERAT_MIN_SECTION_WORDS);
  });

  it("leaves a long referat as it is", () => {
    const b = calculateAcademicVolumeBudget(25, "COURSEWORK");
    const sections = Object.fromEntries(CHAPTER_KEYS.map((k) => [k, b.sections[k]])) as Parameters<
      typeof fitReferatSections
    >[0];
    expect(fitReferatSections(sections, 25)).toBe(sections);
  });
});
