/**
 * Uzbek Latin: 1995 spelling -> 2026 alphabet.
 *
 * Law signed 21 October 2026 (amendment to "On the introduction of the Uzbek
 * alphabet based on Latin script") replaces four letters:
 *   Oʻ oʻ -> Ö ö,  Gʻ gʻ -> Ğ ğ,  Sh sh -> Ş ş,  Ch ch -> Ç ç
 * "Ng" stops being a separate letter but is still written n + g, and the
 * tutuq belgisi (ta'lim, ma'no) stays, so both are left untouched.
 * The detailed spelling rules were not yet adopted, so this only swaps letters.
 */

export type UzScript = "old" | "new";

/** Every apostrophe-like character people use for oʻ / gʻ. */
const APOS = "'‘’ʻʼ`´";

/**
 * English and brand words that show up inside Uzbek text. Their "sh"/"ch"
 * must stay as they are. (oʻ / gʻ never occur in them, so only sh/ch matter.)
 */
const FOREIGN_WORDS = new Set([
  "english",
  "chatgpt",
  "chat",
  "chats",
  "chart",
  "charts",
  "check",
  "checker",
  "checklist",
  "cheat",
  "chrome",
  "chromium",
  "dashboard",
  "flash",
  "fresh",
  "push",
  "shop",
  "shopify",
  "show",
  "share",
  "shell",
  "shift",
  "short",
  "shorts",
  "cash",
  "cashback",
  "coach",
  "coaching",
  "pitch",
  "tech",
  "school",
  "research",
  "teacher",
  "approach",
  "each",
  "which",
  "such",
  "much",
  "machine",
  "search",
  "match",
  "switch",
  "sketch",
  "branch",
  "launch",
  "lunch",
  "touch",
  "fashion",
  "smartphone",
  "photoshop",
  "hashtag",
  "bash",
  "hash",
  "crash",
  "splash",
  "publish",
  "finish",
  "polish",
  "british",
  "spanish",
  "turkish",
  "dutch",
  "french",
  "chinese",
  "child",
  "children",
  "choose",
  "choice",
  "change",
  "channel",
  "chapter",
  "chief",
  "chip",
  "ship",
  "sheet",
  "sheets",
  "she",
  "should",
  "shoe",
  "shopping",
  "workshop",
  "speech",
  "speaking",
  "teaching",
  "bachelor",
  "scholarship",
  "rich",
]);

/** A word is treated as English if it has letters Uzbek Latin never uses. */
function looksForeign(word: string): boolean {
  const lower = word.toLowerCase();
  if (FOREIGN_WORDS.has(lower)) return true;
  // camelCase / brand names like iPhone, ChatGPT, YouTube
  if (/[a-z][A-Z]/.test(word)) return true;
  if (/w/.test(lower)) return true;
  // "c" exists in Uzbek only as part of "ch"
  if (/c(?!h)/.test(lower)) return true;
  // ("tch" / "sch" are Uzbek too: tadqiqotchi, ruscha)
  if (/ph|th|ght|ck/.test(lower)) return true;
  return false;
}

/** "Sh" and "SH" -> capital, "sh" -> small. */
function matchCase(source: string, lower: string, upper: string): string {
  return source[0] === source[0].toUpperCase() ? upper : lower;
}

const URL_OR_EMAIL = /(?:https?:\/\/|www\.)[^\s)<>\]]+|[\w.+-]+@[\w-]+\.[\w.-]+/gi;

/** Latin word, apostrophes included, so oʻ / gʻ stay inside it. */
const WORD = new RegExp(`[A-Za-z${APOS}]+`, "g");

function convertWord(word: string): string {
  let out = word;
  // oʻ -> ö : only when a letter follows ("oʻzbek"), so a closing quote
  // after a word ending in "o" ('Toshkento') is not touched.
  out = out.replace(new RegExp(`([Oo])[${APOS}](?=[A-Za-z])`, "g"), (_m, o: string) =>
    o === "O" ? "Ö" : "ö"
  );
  // gʻ -> ğ : after a letter, or at the start of a word followed by a letter
  out = out.replace(
    new RegExp(`(^|[A-Za-zÖö])([Gg])[${APOS}](?=[A-Za-z]|$)`, "g"),
    (_m, before: string, g: string) => before + (g === "G" ? "Ğ" : "ğ")
  );
  if (/[sScC][hH]/.test(out) && !looksForeign(word.replace(new RegExp(`[${APOS}]`, "g"), ""))) {
    out = out.replace(/[Ss][Hh]/g, (m) => matchCase(m, "ş", "Ş"));
    out = out.replace(/[Cc][Hh]/g, (m) => matchCase(m, "ç", "Ç"));
  }
  return out;
}

/**
 * Code-like tokens stay as written: function names ("CHISQ(", "=MATCH"),
 * dotted names ("CHISQ.TEST", "shop.uz") and file names.
 */
function isCodeToken(full: string, start: number, end: number): boolean {
  const prev = full[start - 1] ?? "";
  const next = full[end] ?? "";
  const afterNext = full[end + 1] ?? "";
  if (next === "(" || next === "_" || prev === "=" || prev === "_") return true;
  if (next === "." && /[A-Za-z]/.test(afterNext)) return true;
  if (prev === "." && /[A-Za-z]/.test(full[start - 2] ?? "")) return true;
  return false;
}

function convertPlain(text: string): string {
  return text.replace(WORD, (word: string, offset: number) =>
    isCodeToken(text, offset, offset + word.length) ? word : convertWord(word)
  );
}

/**
 * Convert Uzbek Latin text written in the 1995 spelling to the 2026 alphabet.
 * Safe to run twice. URLs, e-mails, Cyrillic and English words are kept.
 */
export function toNewUzbekAlphabet(text: string): string {
  if (!text) return text;
  if (!/[OoGg][^\s]|[SsCc][Hh]/.test(text)) return text;
  let result = "";
  let last = 0;
  for (const match of text.matchAll(URL_OR_EMAIL)) {
    const start = match.index ?? 0;
    result += convertPlain(text.slice(last, start)) + match[0];
    last = start + match[0].length;
  }
  return result + convertPlain(text.slice(last));
}

/** Convert every string inside a plain object / array (e.g. a translation table or slide list). */
export function toNewUzbekDeep<T>(value: T): T {
  if (typeof value === "string") return toNewUzbekAlphabet(value) as T;
  if (Array.isArray(value)) return value.map((v) => toNewUzbekDeep(v)) as T;
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = toNewUzbekDeep(v);
    }
    return out as T;
  }
  return value;
}

/** Apply only when the user chose the new alphabet. */
export function applyUzScript<T>(value: T, script: UzScript | undefined | null): T {
  return script === "new" ? toNewUzbekDeep(value) : value;
}

/** Document pages ({ title, content }): only their text changes, page types and numbers stay. */
export function applyUzScriptToPages<T extends { title?: string; content: string }>(
  pages: T[],
  script: UzScript | undefined | null
): T[] {
  if (script !== "new") return pages;
  return pages.map((page) => ({
    ...page,
    title: page.title === undefined ? undefined : toNewUzbekAlphabet(page.title),
    content: toNewUzbekAlphabet(page.content),
  }));
}
