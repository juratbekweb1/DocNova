import { Packer } from "docx";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";

import { accentFromClass, buildCvDocument, type CvDocxOptions } from "./cv-docx";
import { EMPTY_CV, SAMPLE_CV, type CvData } from "./cv-draft";

async function documentXml(cv: CvData, options?: CvDocxOptions) {
  const zip = await JSZip.loadAsync(await Packer.toBuffer(buildCvDocument(cv, options)));
  return zip.file("word/document.xml")!.async("string");
}

describe("CV Word file", () => {
  it("holds everything from the CV under real headings, without tables", async () => {
    const xml = await documentXml(SAMPLE_CV);
    const { personalInfo, experiences, education, skills, languages } = SAMPLE_CV;
    const expected = [
      personalInfo.fullName,
      personalInfo.email,
      ...experiences.flatMap((item) => [item.role, item.company, item.period]),
      ...education.flatMap((item) => [item.school, item.degree, item.year]),
      ...skills,
      ...languages.map((item) => item.name),
    ];
    const text = new DOMParser().parseFromString(xml, "application/xml").documentElement
      .textContent!;
    for (const value of expected) expect(text).toContain(value);
    expect(text).toContain("Ish tajribasi");
    expect(xml).toContain('w:val="Heading1"');
    expect(xml).toContain("<w:numPr>");
    expect(text).not.toContain("•");
    expect(xml).not.toContain("<w:tbl>");
  });

  it("leaves out empty sections and survives odd characters", async () => {
    const xml = await documentXml({
      ...EMPTY_CV,
      personalInfo: { ...EMPTY_CV.personalInfo, fullName: "A\u0002li <b> & Vali" },
    });
    expect(xml).toContain("Ali &lt;b&gt; &amp; Vali");
    expect(xml).not.toContain("Heading1");
  });

  it("follows the template's titles and colour", async () => {
    expect(await documentXml(SAMPLE_CV, { headings: "en" })).toContain("Professional Experience");
    const fresh = await documentXml(SAMPLE_CV, { uzScript: "new" });
    expect(fresh).not.toContain("Ko'nikmalar");
    expect(fresh).toContain(SAMPLE_CV.personalInfo.email);
    expect(accentFromClass("bg-emerald-600")).toBe("065F46");
    expect(accentFromClass("bg-slate-800")).toBe("0F172A");
  });
});
