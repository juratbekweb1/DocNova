const REFERENCES_HEADING = /^#\s+.*(ADABIYOT|АДАБИЁТ|ЛИТЕРАТУР|REFERENCES)/i;

/**
 * A referat flows like one text: a new page only for the title, the plan, each chapter, the
 * conclusion and the references (pages that open with a top-level "# " heading). Sections and
 * the overflow of a long section run on, so a short referat is not stretched to one page per
 * section. With `compact` (a short referat) even chapters run on: only the plan, the start of
 * the text and the references open a new page. The plan of a referat lists no page numbers:
 * they would not match after this.
 */
export function joinReferatPages(contents: string[], opts: { compact?: boolean } = {}): string {
  let out = "";
  contents.forEach((raw, idx) => {
    let content = raw.trim();
    if (idx === 1 || /^#\s+(MUNDARIJA|REJA|СОДЕРЖАНИЕ|МУНДАРИЖА)/im.test(content)) {
      content = content.replace(/\s*\.{4,}\s*\d+\s*$/gm, "");
    }
    const newPage = opts.compact
      ? idx <= 2 || REFERENCES_HEADING.test(content)
      : /^#\s/.test(content);
    if (idx === 0) out = content;
    else out += newPage ? `\n\n---\n\n${content}` : `\n\n${content}`;
  });
  return out;
}
