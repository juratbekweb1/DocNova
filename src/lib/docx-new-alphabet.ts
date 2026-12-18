import JSZip from "jszip";
import { toNewUzbekAlphabet } from "./uzbek-new-alphabet";

/** Body, headers, footers, footnotes: every part of a .docx that holds visible text. */
const TEXT_PART = /^word\/(document|header\d*|footer\d*|footnotes|endnotes)\.xml$/;
const TEXT_RUN = /(<w:t(?:\s[^>]*)?>)([^<]*)(<\/w:t>)/g;

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");
}

function encodeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Rewrite the text of a WordprocessingML part into the 2026 Uzbek alphabet. */
export function convertWordXmlToNewUzbek(xml: string): string {
  return xml.replace(TEXT_RUN, (whole, open: string, text: string, close: string) => {
    const plain = decodeXml(text);
    const next = toNewUzbekAlphabet(plain);
    return next === plain ? whole : open + encodeXml(next) + close;
  });
}

/**
 * Convert a finished Word file to the new Uzbek alphabet (ö, ğ, ş, ç).
 * Working on the finished file covers the AI text and every label the
 * exporter adds (title page, contents, QR passport) in one place.
 */
export async function convertDocxToNewUzbek(buffer: Buffer): Promise<Buffer> {
  const zip = await JSZip.loadAsync(buffer);
  const parts = Object.keys(zip.files).filter((name) => TEXT_PART.test(name));
  for (const name of parts) {
    const xml = await zip.file(name)!.async("string");
    zip.file(name, convertWordXmlToNewUzbek(xml));
  }
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
