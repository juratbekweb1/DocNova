export type MarkdownBlock =
  { kind: "text"; text: string } | { kind: "table"; head: string[]; rows: string[][] };

const DIVIDER = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, "|"));
}

/** Splits an answer into plain Markdown and its tables, which react-markdown alone cannot draw. */
export function splitMarkdownTables(markdown: string): MarkdownBlock[] {
  const lines = markdown.split("\n");
  const blocks: MarkdownBlock[] = [];
  let text: string[] = [];
  let inCode = false;
  const flush = () => {
    if (text.join("").trim()) blocks.push({ kind: "text", text: text.join("\n") });
    text = [];
  };
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*```/.test(lines[i])) inCode = !inCode;
    const next = lines[i + 1];
    const head = cells(lines[i]);
    if (
      !inCode &&
      lines[i].includes("|") &&
      next?.includes("|") &&
      DIVIDER.test(next) &&
      cells(next).length === head.length
    ) {
      flush();
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].includes("|")) {
        const row = cells(lines[i++]);
        rows.push(head.map((_, col) => row[col] ?? ""));
      }
      i--;
      blocks.push({ kind: "table", head, rows });
    } else {
      text.push(lines[i]);
    }
  }
  flush();
  return blocks;
}
