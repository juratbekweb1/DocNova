import { expect, it } from "vitest";
import { splitMarkdownTables } from "./markdown-tables";

it("separates a table from the text around it", () => {
  expect(
    splitMarkdownTables("Oldin\n\n| A | B |\n|---|:-:|\n| 1 | **2** |\n| 3 |\n\nKeyin")
  ).toEqual([
    { kind: "text", text: "Oldin\n" },
    {
      kind: "table",
      head: ["A", "B"],
      rows: [
        ["1", "**2**"],
        ["3", ""],
      ],
    },
    { kind: "text", text: "\nKeyin" },
  ]);
});

it("leaves code, rules and lone pipes as text", () => {
  for (const text of ["a | b", "Matn\n---\nmatn", "```\n| a | b |\n|---|---|\n```"]) {
    expect(splitMarkdownTables(text)).toEqual([{ kind: "text", text }]);
  }
});
