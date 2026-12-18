import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { convertDocxToNewUzbek, convertWordXmlToNewUzbek } from "./docx-new-alphabet";

describe("convertWordXmlToNewUzbek", () => {
  it("converts only the text runs, not tags or attributes", () => {
    const xml =
      '<w:p><w:r><w:rPr><w:rStyle w:val="shCh"/></w:rPr><w:t xml:space="preserve">O&apos;zbekiston shahri &amp; choy</w:t></w:r></w:p>';
    expect(convertWordXmlToNewUzbek(xml)).toBe(
      '<w:p><w:r><w:rPr><w:rStyle w:val="shCh"/></w:rPr><w:t xml:space="preserve">Özbekiston şahri &amp; çoy</w:t></w:r></w:p>'
    );
  });
});

describe("convertDocxToNewUzbek", () => {
  it("rewrites a real Word file", async () => {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({ children: [new TextRun("O‘ZBEKISTON RESPUBLIKASI")] }),
            new Paragraph({
              children: [new TextRun({ text: "Kurs ishi: bog‘ va o‘quvchilar", bold: true })],
            }),
          ],
        },
      ],
    });
    const original = await Packer.toBuffer(doc);
    const converted = await convertDocxToNewUzbek(original);
    const xml = await (await JSZip.loadAsync(converted)).file("word/document.xml")!.async("string");
    expect(xml).toContain("ÖZBEKISTON RESPUBLIKASI");
    expect(xml).toContain("Kurs işi: boğ va öquvçilar");
    expect(xml).not.toContain("O‘ZBEKISTON");
  });
});
