import JSZip from "jszip";
import { describe, expect, it, vi } from "vitest";

import { docxFileName, generateWordDocumentBuffer } from "./telegram-docnova-ai";
import { createTextDocxBuffer } from "./text-docx";

const upsert = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({ prisma: { verificationToken: { upsert } } }));

const documentXml = async (buffer: Buffer) =>
  (await JSZip.loadAsync(buffer)).file("word/document.xml")!.async("string");

describe("Word file from text", () => {
  it("turns AI markdown into headings, lists and bold text", async () => {
    const xml = await documentXml(
      await createTextDocxBuffer("# Sarlavha\n\n- **Muhim** <band>\n\n---\n\n2 * 3 * 4 = 24", {
        title: "Matn",
        markdown: true,
      })
    );
    expect(xml).toContain('w:val="Heading1"');
    expect(xml).toContain("<w:numPr>");
    expect(xml).toContain("&lt;band&gt;");
    expect(xml).toContain("2 * 3 * 4 = 24");
    expect(xml).not.toMatch(/\*\*|# |---/);
  });

  it("keeps the text of a PDF as it is, with its line breaks", async () => {
    const xml = await documentXml(
      await createTextDocxBuffer("# 1-qator\r\n**2-qator**\u0002\n\nYangi abzas", { title: "PDF" })
    );
    expect(xml).toContain("# 1-qator");
    expect(xml).toContain("**2-qator**<");
    expect(xml.match(/<w:br\/>/g)).toHaveLength(1);
    expect(xml.match(/<w:p>/g)).toHaveLength(2);
  });
});

describe("Word file from the Telegram bot", () => {
  const body = "# Kirish\n\nMatn **qalin**\n\n---\n\n| A | B |\n| --- | --- |\n| 1 | 2 |";

  it("is a real .docx with tables and page breaks, and records nothing", async () => {
    const xml = await documentXml(
      await generateWordDocumentBuffer({ title: "Ish", bodyContent: body })
    );
    expect(xml).toContain("<w:tbl>");
    expect(xml.match(/<w:pageBreakBefore\/>/g)).toHaveLength(1);
    expect(upsert).not.toHaveBeenCalled();
  });

  it("centres the first page only when it is a title page", async () => {
    const plain = await documentXml(
      await generateWordDocumentBuffer({ title: "Insho", bodyContent: "Oddiy abzas" })
    );
    const cover = await documentXml(
      await generateWordDocumentBuffer({
        title: "Kurs ishi",
        bodyContent: "Oddiy abzas\n\n**Toshkent — 2026**\n\n---\n\nMatn",
      })
    );
    expect(plain).not.toContain('<w:jc w:val="center"/>');
    expect(cover.indexOf('<w:jc w:val="center"/>')).toBeLessThan(cover.indexOf("Oddiy abzas"));
  });

  it("gives works saved under an old .doc name a .docx name", () => {
    expect(docxFileName("Referat.doc")).toBe("Referat.docx");
    expect(docxFileName("Referat.docx")).toBe("Referat.docx");
    expect(docxFileName()).toBe("Hujjat.docx");
  });
});
