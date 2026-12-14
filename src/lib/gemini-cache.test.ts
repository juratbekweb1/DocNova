// @vitest-environment node
import { describe, expect, it } from "vitest";
import { extractJsonText, isCacheableResult } from "./gemini";

describe("Gemini duplicate cache", () => {
  it("keeps any plain-text reply", () => {
    expect(isCacheableResult("Salom", false)).toBe(true);
    expect(isCacheableResult("Salom", undefined)).toBe(true);
  });

  it("keeps a JSON reply that parses, fenced or not", () => {
    expect(isCacheableResult('{"slides":[]}', true)).toBe(true);
    expect(isCacheableResult('```json\n{"slides":[1]}\n```', true)).toBe(true);
    expect(isCacheableResult('Mana: {"a":1} tayyor', true)).toBe(true);
  });

  it("never keeps a broken JSON reply, so a retry asks the AI again", () => {
    expect(isCacheableResult('{"slides":[{"title":"Kirish"', true)).toBe(false);
    expect(isCacheableResult("", true)).toBe(false);
  });

  it("pulls the JSON out of a fenced block or the outer braces", () => {
    expect(extractJsonText('```json\n{"a":1}\n```')).toBe('{"a":1}');
    expect(extractJsonText('oldin {"a":{"b":2}} keyin')).toBe('{"a":{"b":2}}');
    expect(extractJsonText('[{"n":1},{"n":2}]')).toBe('[{"n":1},{"n":2}]');
    expect(extractJsonText('[izoh] {"a":1}')).toBe('{"a":1}');
  });
});
