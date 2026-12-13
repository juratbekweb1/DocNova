/**
 * The AI writes amaliy ish solutions as chains like
 *   "r = 1234 / √(1300 × 1180) = 1234 / 1238,5 = 0,86"
 * and now and then gets the last number wrong (0,86 where 0,996 is right). This file
 * re-computes every purely numeric part of such a chain, fixes a wrong result that follows it,
 * and then puts the fixed value wherever the same problem repeated the wrong one
 * (later steps, the answer, the interpretation).
 */

export interface ArithmeticFix {
  from: string;
  to: string;
}

const NUMBER_RE = /^(?:\d{1,3}(?:,\d{3}){2,}|\d{1,3}(?:[  ]\d{3})+|\d+)(?:[.,]\d+)?/;

function parseNumberToken(token: string): number {
  if (/^\d{1,3}(?:,\d{3}){2,}/.test(token)) {
    return Number(token.replace(/,(?=\d{3})/g, "").replace(/,/g, "."));
  }
  return Number(token.replace(/[  ]/g, "").replace(",", "."));
}

type Tok = { t: "num"; v: number } | { t: "op"; v: string };

function tokenize(expr: string): Tok[] | null {
  const out: Tok[] = [];
  let i = 0;
  const s = expr.replace(/\bsqrt\b/gi, "√");
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    const num = s.slice(i).match(NUMBER_RE);
    if (num) {
      out.push({ t: "num", v: parseNumberToken(num[0]) });
      i += num[0].length;
      continue;
    }
    if ("+-−–*×·/÷:^()√²³".includes(ch)) {
      const op =
        ch === "−" || ch === "–"
          ? "-"
          : ch === "×" || ch === "·"
            ? "*"
            : ch === "÷" || ch === ":"
              ? "/"
              : ch;
      out.push({ t: "op", v: op });
      i++;
      continue;
    }
    return null; // a letter, a symbol or a unit: not a pure numeric expression
  }
  return out;
}

/** Evaluates a pure arithmetic expression; null for anything else. */
export function evaluateArithmetic(expr: string): number | null {
  const toks = tokenize(expr);
  if (!toks || toks.length === 0) return null;
  let pos = 0;
  const peek = () => toks[pos];
  const isOp = (v: string) => peek()?.t === "op" && peek()!.v === v;

  const parseExpr = (): number => {
    let v = parseTerm();
    while (isOp("+") || isOp("-")) {
      const op = (toks[pos++] as { v: string }).v;
      const r = parseTerm();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  const parseTerm = (): number => {
    let v = parseUnary();
    while (isOp("*") || isOp("/")) {
      const op = (toks[pos++] as { v: string }).v;
      const r = parseUnary();
      v = op === "*" ? v * r : v / r;
    }
    return v;
  };
  const parseUnary = (): number => {
    if (isOp("-")) {
      pos++;
      return -parseUnary();
    }
    if (isOp("+")) {
      pos++;
      return parseUnary();
    }
    return parsePower();
  };
  const parsePower = (): number => {
    let v = parsePostfix();
    if (isOp("^")) {
      pos++;
      v = Math.pow(v, parseUnary());
    }
    return v;
  };
  const parsePostfix = (): number => {
    let v = parsePrimary();
    while (isOp("²") || isOp("³")) {
      v = Math.pow(v, (toks[pos++] as { v: string }).v === "²" ? 2 : 3);
    }
    return v;
  };
  const parsePrimary = (): number => {
    const tok = toks[pos];
    if (!tok) throw new Error("end");
    if (tok.t === "num") {
      pos++;
      return tok.v;
    }
    if (tok.v === "√") {
      pos++;
      return Math.sqrt(parsePostfix());
    }
    if (tok.v === "(") {
      pos++;
      const v = parseExpr();
      if (!isOp(")")) throw new Error("paren");
      pos++;
      return v;
    }
    throw new Error("token");
  };

  try {
    const v = parseExpr();
    if (pos !== toks.length || !Number.isFinite(v)) return null;
    return v;
  } catch {
    return null;
  }
}

function hasOperator(expr: string): boolean {
  return /[+\-−–*×·/÷^√²³]|sqrt/i.test(expr.replace(/^\s*-/, ""));
}

function decimalsOf(token: string): number {
  const m = token.match(/[.,](\d+)$/);
  if (!m || /^\d{1,3}(?:,\d{3}){2,}$/.test(token)) return 0;
  return m[1].length;
}

/** Same separator and at least as many decimals as the AI used, and 3 significant digits. */
function formatLike(value: number, original: string): string {
  const shown = decimalsOf(original);
  const abs = Math.abs(value);
  const sig = abs > 0 && abs < 1 ? Math.ceil(-Math.log10(abs)) + 2 : 0;
  const decimals = Math.min(6, Math.max(shown, sig));
  let text = value.toFixed(decimals);
  if (decimals > shown) text = text.replace(/0+$/, "").replace(/\.$/, "");
  return original.includes(",") && decimalsOf(original) > 0 ? text.replace(".", ",") : text;
}

function closeEnough(expected: number, shown: number, token: string): boolean {
  const roundingSlack = 0.6 * Math.pow(10, -decimalsOf(token));
  return Math.abs(expected - shown) <= Math.max(roundingSlack, Math.abs(expected) * 0.01);
}

/**
 * Checks one "a = b = c" line. Every segment that is a numeric expression must equal the
 * number in the segment after it; a wrong number is replaced.
 */
export function fixArithmeticLine(line: string): { line: string; fixes: ArithmeticFix[] } {
  const parts = line.split(/(=|≈)/);
  if (parts.length < 5) return { line, fixes: [] };
  const fixes: ArithmeticFix[] = [];
  // parts: seg0, sep, seg1, sep, seg2, ...
  for (let i = 0; i + 2 < parts.length; i += 2) {
    const expr = parts[i];
    if (!hasOperator(expr)) continue;
    const expected = evaluateArithmetic(expr);
    if (expected === null) continue;

    const next = parts[i + 2];
    const lead = next.match(/^(\s*)(-?)(\S[\s\S]*)?$/);
    if (!lead || !lead[3]) continue;
    const numMatch = lead[3].match(NUMBER_RE);
    if (!numMatch) continue;
    const rest = lead[3].slice(numMatch[0].length);
    if (/^\s*[+\-−–*×·/÷^²³(]/.test(rest)) continue; // the next segment is an expression too
    const token = numMatch[0];
    const shown = (lead[2] ? -1 : 1) * parseNumberToken(token);
    if (closeEnough(expected, shown, token)) continue;

    const fixed = formatLike(expected, token);
    const fromText = `${lead[2]}${token}`;
    const toText = fixed.startsWith("-") ? fixed : `${expected < 0 ? "-" : ""}${fixed}`;
    parts[i + 2] = `${lead[1]}${toText}${rest}`;
    fixes.push({ from: fromText, to: toText });
  }
  return { line: parts.join(""), fixes };
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Replaces a wrong result wherever the problem repeated it. Only values that are distinctive
 * enough to be that result (a decimal part or three digits) are carried, so a stray "2" or "10"
 * elsewhere in the text is never touched.
 */
export function propagateFixes(text: string, fixes: ArithmeticFix[]): string {
  let out = text;
  for (const { from, to } of fixes) {
    const bare = from.replace(/^-/, "");
    if (!/[.,]\d/.test(bare) && bare.replace(/\D/g, "").length < 3) continue;
    const variants = new Set([from, from.replace(",", "."), from.replace(".", ",")]);
    for (const v of variants) {
      const toV = v.includes(",") ? to.replace(".", ",") : to.replace(",", ".");
      out = out.replace(new RegExp(`(?<![\\d.,])${escapeRe(v)}(?![\\d]|[.,]\\d)`, "g"), toV);
    }
  }
  return out;
}
