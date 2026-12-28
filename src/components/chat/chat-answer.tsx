import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { splitMarkdownTables } from "@/lib/ai/markdown-tables";

const markdownClass =
  "text-foreground space-y-3 text-sm leading-relaxed break-words " +
  "[&_a]:text-gilt [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 " +
  "[&_code]:bg-surface-elevated [&_code]:rounded [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[13px] " +
  "[&_h1]:text-base [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-bold [&_h3]:font-semibold " +
  "[&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 " +
  "[&_pre]:bg-surface-elevated [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:p-3 " +
  "[&_strong]:font-semibold";

const components: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
    </a>
  ),
};
const inline: Components = { ...components, p: ({ children }) => <>{children}</> };
const cellClass = "border-border! min-w-24 border px-3 py-2 text-left align-top";

function Cell({ text }: { text: string }) {
  return text.split(/<br\s*\/?>/i).map((line, i) => (
    <span key={i} className="block">
      <ReactMarkdown components={inline} disallowedElements={["img"]}>
        {line}
      </ReactMarkdown>
    </span>
  ));
}

/** One answer of the AI chat: Markdown, tables included. */
export const ChatAnswer = memo(function ChatAnswer({ text }: { text: string }) {
  return (
    <div className={markdownClass}>
      {splitMarkdownTables(text).map((block, i) =>
        block.kind === "text" ? (
          <div key={i} className="space-y-3">
            <ReactMarkdown components={components} disallowedElements={["img"]}>
              {block.text}
            </ReactMarkdown>
          </div>
        ) : (
          <div key={i} className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead className="bg-surface-elevated">
                <tr>
                  {block.head.map((cell, c) => (
                    <th key={c} className={`${cellClass} font-semibold`}>
                      <Cell text={cell} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) => (
                      <td key={c} className={cellClass}>
                        <Cell text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
});
