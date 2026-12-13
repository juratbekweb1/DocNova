"use client";

import React, { forwardRef, useMemo } from "react";
import ReactMarkdown from "react-markdown";

/**
 * Shows an academic work (referat, diplom) as separate A4 sheets, one per "---" page of its
 * markdown, with real heading, table and plan styles. The PDF export captures each sheet as its
 * own page, so the title page stands alone and chapters start on a new page, as in the Word file.
 */

type MDProps = { children?: React.ReactNode };

function extractText(c: unknown): string {
  if (typeof c === "string") return c;
  if (typeof c === "number") return c.toString();
  if (Array.isArray(c)) return c.map(extractText).join("");
  if (c && typeof c === "object" && "props" in c) {
    const props = (c as { props?: { children?: unknown } }).props;
    if (props && props.children) return extractText(props.children);
  }
  return "";
}

function parseTocLine(text: string): { title: string; page: string; isSub: boolean } | null {
  if (!text) return null;
  const match = text.trim().match(/^([^\n]+?)\s*(?:[.·…-]\s*){2,}\s*(\d+)\s*$/);
  if (!match) return null;
  const title = match[1]
    .replace(/^\s*[-*•]\s*/, "")
    .replace(/\*/g, "")
    .trim();
  const page = match[2].trim();
  if (!title || !page) return null;
  return { title, page, isSub: /^\d+\.\d+/.test(title) };
}

function TocRow({ title, page, isSub }: { title: string; page: string; isSub: boolean }) {
  return (
    <div className={`toc-item my-0.5 flex w-full items-baseline ${isSub ? "pl-5" : ""}`}>
      <span className="toc-title max-w-[85%] truncate pr-1 text-xs font-semibold whitespace-nowrap text-black sm:text-sm">
        {title}
      </span>
      <span className="toc-dots mx-1 mb-1 flex-grow border-b border-dotted border-black" />
      <span className="toc-page shrink-0 pl-1 text-xs font-bold whitespace-nowrap text-black sm:text-sm">
        {page}
      </span>
    </div>
  );
}

export const academicMarkdownComponents = {
  h1: ({ children }: MDProps) => (
    <h1 className="my-4 text-center font-serif text-lg font-bold tracking-wide text-black uppercase sm:text-xl">
      {children}
    </h1>
  ),
  h2: ({ children }: MDProps) => (
    <h2 className="mt-5 mb-2 font-serif text-base font-bold tracking-normal text-black sm:text-lg">
      {children}
    </h2>
  ),
  h3: ({ children }: MDProps) => (
    <h3 className="mt-4 mb-1 font-serif text-sm font-semibold text-black sm:text-base">
      {children}
    </h3>
  ),
  ul: ({ children }: MDProps) => (
    <ul className="my-1 w-full list-none space-y-1 p-0 text-black">{children}</ul>
  ),
  ol: ({ children }: MDProps) => (
    <ol className="my-1 ml-5 list-decimal space-y-1 text-black">{children}</ol>
  ),
  li: ({ children }: MDProps) => {
    const toc = parseTocLine(extractText(children));
    if (toc) {
      return (
        <li className="m-0 w-full list-none p-0">
          <TocRow {...toc} />
        </li>
      );
    }
    return (
      <li className="my-0.5 ml-5 list-disc text-xs leading-normal text-black sm:text-sm">
        {children}
      </li>
    );
  },
  p: ({ children }: MDProps) => {
    const toc = parseTocLine(extractText(children));
    if (toc) return <TocRow {...toc} />;
    return (
      <p className="mb-2 text-justify indent-6 text-xs leading-relaxed text-black sm:text-[13px]">
        {children}
      </p>
    );
  },
  table: ({ children }: MDProps) => (
    <div className="my-3 w-full overflow-x-auto">
      <table className="w-full border-collapse border border-black text-[11px] text-black sm:text-xs">
        {children}
      </table>
    </div>
  ),
  th: ({ children }: MDProps) => (
    <th className="border border-black bg-slate-100 p-1.5 text-center text-[11px] font-bold text-black sm:text-xs">
      {children}
    </th>
  ),
  td: ({ children }: MDProps) => (
    <td className="border border-black p-1.5 text-[11px] text-black sm:text-xs">{children}</td>
  ),
  hr: () => <hr className="my-4 border-t-2 border-slate-300" />,
};

/** Splits on the "---" lines the generators put between pages. */
export function splitAcademicPages(markdown: string): string[] {
  return markdown
    .split(/\n[ \t]*-{3,}[ \t]*\n/)
    .map((page) => page.trim())
    .filter(Boolean);
}

/** The sheets to hand to exportElementsToPdf, in order. */
export function academicPdfPages(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(".academic-pdf-page"));
}

export const PagedAcademicDocument = forwardRef<HTMLDivElement, { markdown: string }>(
  function PagedAcademicDocument({ markdown }, ref) {
    const pages = useMemo(() => splitAcademicPages(markdown), [markdown]);
    return (
      <div ref={ref} className="flex w-full flex-col items-center gap-4">
        {pages.map((page, idx) => (
          <div
            key={idx}
            className={`academic-pdf-page w-full max-w-[210mm] shrink-0 rounded-sm border border-slate-200 bg-white font-serif text-sm leading-relaxed break-words text-black shadow-xl print:break-after-page print:border-0 print:shadow-none ${
              idx === 0
                ? "flex flex-col justify-center text-center [&_p]:text-center [&_p]:indent-0"
                : ""
            }`}
            style={{ boxSizing: "border-box", padding: "20mm 20mm 20mm 25mm", minHeight: "297mm" }}
          >
            <ReactMarkdown components={academicMarkdownComponents}>{page}</ReactMarkdown>
          </div>
        ))}
      </div>
    );
  }
);
