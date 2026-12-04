import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Raw SQL is resolved through the connection's search_path, which in production does not
// include "public" (Prisma's own queries always qualify tables). An unqualified table broke
// every Super Admin chart with `relation "AIUsage" does not exist`.
const FILES = ["ai.ts", "dashboard.ts", "finance.ts"];

describe("admin raw SQL", () => {
  it.each(FILES)("%s qualifies every table with its schema", (file) => {
    const source = readFileSync(join(__dirname, file), "utf8");
    const unqualified = source.match(/\b(?:FROM|JOIN)\s+"(?!public"\.)[A-Za-z]+"/g) ?? [];
    expect(unqualified).toEqual([]);
  });
});
