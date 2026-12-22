import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
} from "docx";

import type { CvData } from "@/lib/cv-draft";
import { applyUzScript, type UzScript } from "@/lib/uzbek-new-alphabet";

export type CvHeadings = Record<
  "summary" | "experience" | "education" | "skills" | "languages",
  string
>;

export interface CvDocxOptions {
  /** Hex colour of the name line and section headings, without "#". */
  accent?: string;
  /** Section titles, or a language: the classic templates use English ones on screen too. */
  headings?: "uz" | "en" | CvHeadings;
  /** Spelling of Uzbek text, as the page shows it. */
  uzScript?: UzScript;
}

const HEADINGS = {
  uz: {
    summary: "Xulosa",
    experience: "Ish tajribasi",
    education: "Ta'lim",
    skills: "Ko'nikmalar",
    languages: "Tillar",
  },
  en: {
    summary: "Professional Profile",
    experience: "Professional Experience",
    education: "Education",
    skills: "Skills",
    languages: "Languages",
  },
};

/** Dark enough to read on white paper and in a black-and-white print. */
const ACCENTS: Record<string, string> = {
  amber: "92400E",
  blue: "1E3A8A",
  cyan: "155E75",
  emerald: "065F46",
  indigo: "3730A3",
  orange: "9A3412",
  pink: "9D174D",
  purple: "6B21A8",
  red: "991B1B",
  rose: "881337",
  sky: "075985",
  teal: "115E59",
  violet: "5B21B6",
};

/** The template's colour ("bg-emerald-600") for the Word file; greys become near black. */
export const accentFromClass = (className: string | undefined) =>
  ACCENTS[className?.split("-")[1] ?? ""] ?? "0F172A";

// A4 with 2 cm side margins, in twips.
const PAGE = { width: 11906, height: 16838 };
const MARGIN = { top: 1021, bottom: 1021, left: 1134, right: 1134 };
const TEXT_WIDTH = PAGE.width - MARGIN.left - MARGIN.right;
const MUTED = "475569";
const BULLET = /^\s*[•●▪‣·*–—-]\s+/;

/** Pasted text can hold control characters that make Word refuse the file. */
const clean = (text: string | undefined) =>
  (text ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").trim();

const joined = (parts: (string | undefined)[], separator: string) =>
  parts.map(clean).filter(Boolean).join(separator);

/**
 * One column, real headings and lists, no tables or pictures: resume scanners read this layout
 * reliably, and the person can edit it in Word.
 */
export function buildCvDocument(
  source: CvData,
  { accent = "0F172A", headings = "uz", uzScript = "old" }: CvDocxOptions = {}
): Document {
  const cv = applyUzScript(source, uzScript);
  const titles =
    typeof headings === "object"
      ? headings
      : headings === "uz"
        ? applyUzScript(HEADINGS.uz, uzScript)
        : HEADINGS.en;
  const { personalInfo } = cv;
  const children: Paragraph[] = [];

  const section = (title: string, body: Paragraph[]) => {
    if (body.length === 0) return;
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        keepNext: true,
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, space: 2, color: accent } },
        children: [new TextRun(title)],
      }),
      ...body
    );
  };

  const lines = (text: string) =>
    clean(text)
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .map((line) =>
        BULLET.test(line)
          ? new Paragraph({
              numbering: { reference: "cv-bullets", level: 0 },
              spacing: { after: 40 },
              children: [new TextRun(line.replace(BULLET, "").trim())],
            })
          : new Paragraph({ spacing: { after: 60 }, children: [new TextRun(line.trim())] })
      );

  /** "Role, Company" on the left and the dates on the right edge. */
  const entry = (main: string, second: string, date: string, keepNext: boolean) => {
    const runs: TextRun[] = [];
    if (clean(main)) runs.push(new TextRun({ text: clean(main), bold: true }));
    if (clean(second)) runs.push(new TextRun(`${runs.length ? ", " : ""}${clean(second)}`));
    if (clean(date)) runs.push(new TextRun({ text: `\t${clean(date)}`, color: MUTED }));
    return new Paragraph({
      keepNext,
      spacing: { before: 120, after: 40 },
      tabStops: [{ type: TabStopType.RIGHT, position: TEXT_WIDTH }],
      children: runs,
    });
  };

  if (clean(personalInfo.fullName)) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.TITLE,
        children: [new TextRun(clean(personalInfo.fullName))],
      })
    );
  }
  if (clean(personalInfo.role)) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [new TextRun({ text: clean(personalInfo.role), bold: true, size: 26 })],
      })
    );
  }
  // The website has its own line, or a long address would break in the middle.
  for (const contacts of [
    joined([personalInfo.phone, personalInfo.email, personalInfo.location], "  |  "),
    clean(personalInfo.website),
  ]) {
    if (!contacts) continue;
    children.push(
      new Paragraph({
        spacing: { after: 20 },
        children: [new TextRun({ text: contacts, color: MUTED })],
      })
    );
  }

  section(titles.summary, lines(personalInfo.summary));
  section(
    titles.experience,
    cv.experiences
      .filter((item) => joined([item.role, item.company, item.period, item.description], ""))
      .flatMap((item) => {
        const details = lines(item.description);
        return [entry(item.role, item.company, item.period, details.length > 0), ...details];
      })
  );
  section(
    titles.education,
    cv.education
      .filter((item) => joined([item.school, item.degree, item.year], ""))
      .map((item) => entry(item.degree, item.school, item.year, false))
  );
  const skills = joined(cv.skills, ", ");
  section(titles.skills, skills ? [new Paragraph({ children: [new TextRun(skills)] })] : []);
  const languages = joined(
    cv.languages
      .filter((item) => clean(item.name))
      .map((item) =>
        clean(item.level) ? `${clean(item.name)} (${clean(item.level)})` : item.name
      ),
    ", "
  );
  section(
    titles.languages,
    languages ? [new Paragraph({ children: [new TextRun(languages)] })] : []
  );

  return new Document({
    creator: clean(personalInfo.fullName) || "DocNova",
    title: joined([personalInfo.fullName, personalInfo.role], " - ") || "CV",
    styles: {
      default: {
        document: {
          run: { font: "Calibri", size: 22, color: "1E293B" },
          paragraph: { spacing: { line: 264 } },
        },
        title: {
          run: { font: "Calibri", size: 44, bold: true, color: accent },
          paragraph: { spacing: { after: 20 }, alignment: AlignmentType.LEFT },
        },
        heading1: {
          run: { font: "Calibri", size: 25, bold: true, color: accent },
          paragraph: { spacing: { before: 260, after: 100 } },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: "cv-bullets",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 360, hanging: 240 } } },
            },
          ],
        },
      ],
    },
    sections: [{ properties: { page: { size: PAGE, margin: MARGIN } }, children }],
  });
}

export async function createCvDocx(cv: CvData, options?: CvDocxOptions): Promise<Blob> {
  return Packer.toBlob(buildCvDocument(cv, options));
}
