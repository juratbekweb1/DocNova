import { Document, HeadingLevel, LevelFormat, Packer, Paragraph, TextRun } from "docx";

export interface TextDocxOptions {
  /** The document's name in its properties. */
  title: string;
  /** A heading above the text. */
  heading?: string;
  /** Text written by the AI: "# ", "- " and "**bold**" become headings, lists and bold text. */
  markdown?: boolean;
}

const HEADING_LEVELS = [
  HeadingLevel.HEADING_1,
  HeadingLevel.HEADING_2,
  HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4,
];

/** Text taken from a PDF can hold control characters that make Word refuse the file. */
const clean = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .replace(/\f/g, "\n\n")
    .replace(/[\u0000-\u0008\u000B\u000E-\u001F\uFFFE\uFFFF]/g, "");

const inlineRuns = (text: string) =>
  text
    .split(/(\*\*[^*]+\*\*|\*[^\s*](?:[^*]*[^\s*])?\*)/)
    .filter(Boolean)
    .map((part) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) return new TextRun({ text: part.slice(2, -2), bold: true });
      if (/^\*[^*]+\*$/.test(part)) return new TextRun({ text: part.slice(1, -1), italics: true });
      return new TextRun(part);
    });

function markdownParagraph(line: string): Paragraph {
  const heading = line.match(/^(#{1,6})\s+(.*)$/);
  if (heading) {
    return new Paragraph({
      heading: HEADING_LEVELS[Math.min(heading[1].length, HEADING_LEVELS.length) - 1],
      keepNext: true,
      children: [new TextRun(heading[2].replace(/\*\*/g, ""))],
    });
  }
  const bullet = line.match(/^[-*•]\s+(.*)$/);
  if (bullet) {
    return new Paragraph({
      numbering: { reference: "text-bullets", level: 0 },
      children: inlineRuns(bullet[1]),
    });
  }
  return new Paragraph({ children: inlineRuns(line) });
}

/** An empty line starts a new paragraph; a single line break stays a line break. */
const plainParagraph = (block: string) =>
  new Paragraph({
    children: block
      .split("\n")
      .map((line, index) => new TextRun({ text: line, break: index ? 1 : undefined })),
  });

/** A simple, editable Word document from text. */
export function buildTextDocument(
  source: string,
  { title, heading, markdown = false }: TextDocxOptions
): Document {
  const text = clean(source);
  const body = markdown
    ? text
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line && !/^(-{3,}|\*{3,}|_{3,})$/.test(line))
        .map(markdownParagraph)
    : text
        .split(/\n\s*\n/)
        .map((block) => block.replace(/^\n+|\s+$/g, ""))
        .filter((block) => block.trim())
        .map(plainParagraph);
  const headingText = clean(heading ?? "").trim();
  const headingStyle = (size: number) => ({
    run: { font: "Calibri", size, bold: true, color: "000000" },
    paragraph: { spacing: { before: 240, after: 100 } },
  });

  return new Document({
    creator: "DocNova",
    title: clean(title),
    styles: {
      default: {
        document: {
          run: { font: "Calibri", size: 22, color: "111111" },
          paragraph: { spacing: { line: 320, after: 120 } },
        },
        heading1: headingStyle(32),
        heading2: headingStyle(27),
        heading3: headingStyle(24),
        heading4: headingStyle(22),
      },
    },
    numbering: {
      config: [
        {
          reference: "text-bullets",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              style: { paragraph: { indent: { left: 500, hanging: 260 } } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        // A4 with 2 cm margins, in twips.
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
          },
        },
        children: headingText
          ? [
              new Paragraph({
                heading: HeadingLevel.HEADING_1,
                children: [new TextRun(headingText)],
              }),
              ...body,
            ]
          : body,
      },
    ],
  });
}

export const createTextDocx = (text: string, options: TextDocxOptions): Promise<Blob> =>
  Packer.toBlob(buildTextDocument(text, options));

export const createTextDocxBuffer = (text: string, options: TextDocxOptions): Promise<Buffer> =>
  Packer.toBuffer(buildTextDocument(text, options));
