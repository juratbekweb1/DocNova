/**
 * Slide layout engine. Turns one SlideItem into positioned shapes (inches on a
 * 10 x 5.625 in, 16:9 slide). The PPTX writer and the canvas renderer (PDF and
 * on-screen preview) draw these shapes 1:1, so all three outputs match.
 *
 * Font sizes are picked with a conservative text-width estimate, so text fits
 * its box in PowerPoint, Google Slides and the canvas alike.
 */
import type { DeckTheme } from "./theme";
import type {
  SlideCallout,
  SlideCard,
  SlideChart,
  SlideCompare,
  SlideItem,
  SlideStat,
  SlideTable,
  SlideTimelineItem,
} from "./types";

export const SLIDE_W = 10;
export const SLIDE_H = 5.625;
/** Line height as a multiple of the font size. */
export const LINE_SPACING = 1.2;
/** Space between bullet and text, inches. */
export const BULLET_INDENT = 0.15;

export interface Run {
  text: string;
  bold?: boolean;
  italic?: boolean;
  color?: string;
}

export interface Para {
  runs: Run[];
  bullet?: boolean;
  /** Points after the paragraph. */
  spaceAfter?: number;
}

export type Align = "left" | "center" | "right";

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Prim =
  | (Box & {
      kind: "rect";
      fill?: string;
      line?: string;
      lineW?: number;
      /** Corner radius in inches. */
      radius?: number;
      /** Draw an ellipse filling the box instead of a rectangle. */
      ellipse?: boolean;
    })
  | (Box & {
      kind: "text";
      paras: Para[];
      size: number;
      color: string;
      bold?: boolean;
      italic?: boolean;
      align?: Align;
      valign?: "top" | "middle" | "bottom";
      /** Bullet colour (defaults to the text colour). */
      bulletColor?: string;
    })
  | (Box & { kind: "image"; line?: string })
  | (Box & {
      kind: "chart";
      chart: SlideChart;
      colors: string[];
      ink: string;
      muted: string;
      grid: string;
    })
  | (Box & {
      kind: "table";
      table: SlideTable;
      size: number;
      colW: number[];
      rowH: number[];
      headFill: string;
      headInk: string;
      ink: string;
      border: string;
      alt: string;
    });

export type TextPrim = Extract<Prim, { kind: "text" }>;

export interface SlideLayout {
  background: string;
  prims: Prim[];
}

export interface LayoutOptions {
  index: number;
  total: number;
  theme: DeckTheme;
  /** Cover line naming who prepared the deck, e.g. "TAYYORLADI: Ali Valiyev". */
  author?: string;
  /** Whether the slide's photo loaded (layouts reserve no photo space without one). */
  hasPhoto: boolean;
  /** Photo column side on content slides. */
  photoSide?: "left" | "right";
}

// ---------------------------------------------------------------------------
// Text measuring
// ---------------------------------------------------------------------------

/** Average glyph width as a share of the font size (wide side of Calibri/Arial). */
const CHAR_W = 0.52;
const CHAR_W_BOLD = 0.56;

export function measureLines(para: Para, width: number, size: number): number {
  const avail = Math.max(0.2, para.bullet ? width - BULLET_INDENT : width);
  let lines = 1;
  let cur = 0;
  for (const run of para.runs) {
    const factor = (run.bold ? CHAR_W_BOLD : CHAR_W) * (size / 72);
    for (const word of run.text.split(/\s+/).filter(Boolean)) {
      const ww = (word.length + 1) * factor;
      if (cur > 0 && cur + ww > avail) {
        lines++;
        cur = ww;
      } else {
        cur += ww;
      }
      while (cur > avail) {
        lines++;
        cur -= avail;
      }
    }
  }
  return lines;
}

export function textHeight(paras: Para[], width: number, size: number): number {
  return paras.reduce(
    (h, p) =>
      h + (measureLines(p, width, size) * size * LINE_SPACING) / 72 + (p.spaceAfter ?? 0) / 72,
    0
  );
}

/** Largest size (0.5 pt steps) whose text fits the box; `min` when none does. */
export function fitSize(paras: Para[], w: number, h: number, max: number, min: number): number {
  for (let s = max; s >= min; s -= 0.5) {
    if (textHeight(paras, w, s) <= h) return s;
  }
  return min;
}

const plain = (text: string, extra: Partial<Run> = {}): Para => ({ runs: [{ text, ...extra }] });

/** "Key term: explanation" → bold key term. */
export function pointPara(text: string): Para {
  const colon = text.indexOf(":");
  if (colon >= 2 && colon <= 45 && colon < text.length - 2) {
    return {
      bullet: true,
      spaceAfter: 3,
      runs: [{ text: text.slice(0, colon + 1), bold: true }, { text: text.slice(colon + 1) }],
    };
  }
  return { bullet: true, spaceAfter: 3, runs: [{ text }] };
}

function text(
  box: Box,
  paras: Para[],
  size: number,
  color: string,
  extra: Partial<TextPrim> = {}
): TextPrim {
  return { kind: "text", ...box, paras, size, color, valign: "top", ...extra };
}

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

const CARD_PAD_X = 0.17;
const CARD_PAD_Y = 0.1;
const GAP = 0.12;
const headSizeFor = (size: number) => Math.min(size + 1.5, 12.5);

function cardInnerW(w: number) {
  return w - CARD_PAD_X - 0.12;
}

function cardNeed(card: SlideCard, w: number, size: number): number {
  const inner = cardInnerW(w);
  let h = CARD_PAD_Y * 2;
  if (card.heading)
    h += textHeight([plain(card.heading, { bold: true })], inner, headSizeFor(size));
  if (card.heading && card.points.length) h += 0.05;
  if (card.points.length) h += textHeight(card.points.map(pointPara), inner, size);
  return h;
}

const MIN_SIZE = 6.5;

/** Cuts text at a word boundary to about `share` of its length and adds "…". */
function shorten(text: string, share: number): string {
  const target = Math.max(12, Math.floor(text.replace(/…$/, "").length * share));
  const base = text.replace(/…$/, "");
  if (base.length <= target) return base.length > 12 ? base.slice(0, -4).trimEnd() + "…" : base;
  const cut = base.slice(0, target);
  const space = cut.lastIndexOf(" ");
  return (space > target * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.–-]+$/, "") + "…";
}

/** `text` shortened with "…" until it fits `w` x `h` at `min` pt. */
function fitShort(text: string, w: number, h: number, min: number, bold = false): string {
  let out = text;
  for (let guard = 0; guard < 40 && out.length > 14; guard++) {
    if (textHeight([plain(out, { bold })], w, min) <= h) break;
    out = shorten(out, 0.85);
  }
  return out;
}

/**
 * Cards whose text fits once `fits` says yes at the smallest font: the longest point is cut
 * first, then the last point of the fullest card is dropped. Too much AI text would otherwise
 * spill out of the card in PowerPoint. The slide's full text stays in the editor.
 */
function trimCards(cards: SlideCard[], fits: (cards: SlideCard[]) => boolean): SlideCard[] {
  if (fits(cards)) return cards;
  let out = cards.map((c) => ({ heading: c.heading, points: [...c.points] }));
  for (let guard = 0; guard < 200 && !fits(out); guard++) {
    let ci = -1;
    let pi = -1;
    let longest = 0;
    out.forEach((c, i) =>
      c.points.forEach((p, j) => {
        if (p.length > longest) {
          longest = p.length;
          ci = i;
          pi = j;
        }
      })
    );
    if (longest > 40) {
      out[ci].points[pi] = shorten(out[ci].points[pi], 0.8);
      continue;
    }
    const fullest = out.reduce(
      (best, c, i) => (c.points.length > out[best].points.length ? i : best),
      0
    );
    if (out[fullest].points.length > 1) {
      out[fullest].points.pop();
      continue;
    }
    // One short point per card left: shorten headings, then points, as a last resort.
    const longHead = out.reduce(
      (best, c, i) => (c.heading.length > out[best].heading.length ? i : best),
      0
    );
    if (out[longHead].heading.length > 20) {
      out[longHead].heading = shorten(out[longHead].heading, 0.75);
      continue;
    }
    if (longest > 14) {
      out[ci].points[pi] = shorten(out[ci].points[pi], 0.75);
      continue;
    }
    out = out.map((c) => ({ heading: c.heading, points: [] }));
    break;
  }
  return out;
}

function cardPrims(
  box: Box,
  card: SlideCard,
  edge: string,
  theme: DeckTheme,
  size: number
): Prim[] {
  const inner = cardInnerW(box.w);
  const x = box.x + CARD_PAD_X;
  let y = box.y + CARD_PAD_Y;
  const prims: Prim[] = [
    {
      kind: "rect",
      ...box,
      fill: theme.card,
      line: theme.cardBorder,
      lineW: 0.75,
      radius: 0.06,
    },
    { kind: "rect", x: box.x, y: box.y, w: 0.055, h: box.h, fill: edge },
  ];
  if (card.heading) {
    const hs = headSizeFor(size);
    const hh = textHeight([plain(card.heading, { bold: true })], inner, hs);
    prims.push(
      text({ x, y, w: inner, h: hh }, [plain(card.heading)], hs, theme.ink, { bold: true })
    );
    y += hh + 0.05;
  }
  if (card.points.length) {
    prims.push(
      text(
        { x, y, w: inner, h: Math.max(0.1, box.y + box.h - CARD_PAD_Y - y) },
        card.points.map(pointPara),
        size,
        theme.muted,
        { bulletColor: theme.accent }
      )
    );
  }
  return prims;
}

/** Cards stacked in a column that fill `box`; one font size for the whole column. */
function stackCards(
  cards: SlideCard[],
  box: Box,
  theme: DeckTheme,
  edgeStart: number,
  maxSize = 10.5
): Prim[] {
  if (cards.length === 0) return [];
  const avail = box.h - GAP * (cards.length - 1);
  cards = trimCards(
    cards,
    (cs) => cs.reduce((sum, c) => sum + cardNeed(c, box.w, MIN_SIZE), 0) <= avail
  );
  let size = 6.5;
  for (let s = maxSize; s >= 6.5; s -= 0.5) {
    if (cards.reduce((sum, c) => sum + cardNeed(c, box.w, s), 0) <= avail) {
      size = s;
      break;
    }
  }
  const needs = cards.map((c) => cardNeed(c, box.w, size));
  const extra = Math.max(0, (avail - needs.reduce((a, b) => a + b, 0)) / cards.length);
  const prims: Prim[] = [];
  let y = box.y;
  cards.forEach((card, i) => {
    const h = needs[i] + extra;
    prims.push(
      ...cardPrims(
        { x: box.x, y, w: box.w, h },
        card,
        theme.edges[(edgeStart + i) % theme.edges.length],
        theme,
        size
      )
    );
    y += h + GAP;
  });
  return prims;
}

/** Cards side by side, all `box.h` tall. */
function rowCards(
  cards: SlideCard[],
  box: Box,
  theme: DeckTheme,
  edgeStart: number,
  maxSize = 10
): Prim[] {
  if (cards.length === 0) return [];
  const w = (box.w - GAP * (cards.length - 1)) / cards.length;
  cards = cards.map((c) => trimCards([c], ([one]) => cardNeed(one, w, MIN_SIZE) <= box.h)[0]);
  let size = 6.5;
  for (let s = maxSize; s >= 6.5; s -= 0.5) {
    if (cards.every((c) => cardNeed(c, w, s) <= box.h)) {
      size = s;
      break;
    }
  }
  return cards.flatMap((card, i) =>
    cardPrims(
      { x: box.x + i * (w + GAP), y: box.y, w, h: box.h },
      card,
      theme.edges[(edgeStart + i) % theme.edges.length],
      theme,
      size
    )
  );
}

/** Height a row of cards needs at a readable size, capped to [min, max]. */
function rowNeed(cards: SlideCard[], width: number, min: number, max: number, size = 8.5): number {
  if (cards.length === 0) return 0;
  const w = (width - GAP * (cards.length - 1)) / cards.length;
  const need = Math.max(...cards.map((c) => cardNeed(c, w, size)));
  return Math.min(max, Math.max(min, need));
}

/** 1-2 cards stacked, 3 side by side, 4 as 2x2, 5 as 3 + 2. */
function gridCards(cards: SlideCard[], box: Box, theme: DeckTheme, edgeStart = 0): Prim[] {
  if (cards.length <= 2) return stackCards(cards, box, theme, edgeStart, 11);
  if (cards.length === 3) return rowCards(cards, box, theme, edgeStart, 11);
  const first = cards.length === 4 ? cards.slice(0, 2) : cards.slice(0, 3);
  const second = cards.slice(first.length);
  const h = (box.h - GAP) / 2;
  return [
    ...rowCards(first, { ...box, h }, theme, edgeStart),
    ...rowCards(second, { ...box, y: box.y + h + GAP, h }, theme, edgeStart + first.length),
  ];
}

function chartPanel(box: Box, chart: SlideChart, theme: DeckTheme): Prim[] {
  const inner = box.w - 0.3;
  const titleSize = fitSize([plain(chart.title, { bold: true })], inner, 0.24, 10.5, 8);
  const prims: Prim[] = [
    { kind: "rect", ...box, fill: theme.card, line: theme.cardBorder, lineW: 0.75 },
    { kind: "rect", x: box.x, y: box.y, w: box.w, h: 0.04, fill: theme.dark },
    text(
      { x: box.x + 0.15, y: box.y + 0.12, w: inner, h: 0.24 },
      [plain(chart.title)],
      titleSize,
      theme.ink,
      {
        bold: true,
      }
    ),
  ];
  let top = 0.4;
  if (chart.caption) {
    prims.push(
      text(
        { x: box.x + 0.15, y: box.y + 0.36, w: inner, h: 0.17 },
        [plain(chart.caption)],
        6.5,
        theme.muted
      )
    );
    top = 0.56;
  }
  prims.push({
    kind: "chart",
    x: box.x + 0.08,
    y: box.y + top,
    w: box.w - 0.16,
    h: Math.max(0.6, box.h - top - 0.06),
    chart,
    // One series gets the accent colour; the grey is for the "before" side of comparisons.
    colors: chart.series.length === 1 && chart.type !== "pie" ? [theme.chart[1]] : theme.chart,
    ink: theme.ink,
    muted: theme.muted,
    grid: theme.cardBorder,
  });
  return prims;
}

function calloutPrims(box: Box, c: SlideCallout, theme: DeckTheme, dark = false): Prim[] {
  const inner = box.w - 0.3;
  const prims: Prim[] = [
    {
      kind: "rect",
      ...box,
      fill: dark ? theme.darkPanel : theme.calloutBg,
      line: dark ? theme.darkBorder : theme.calloutBorder,
      lineW: 0.75,
      radius: 0.05,
    },
  ];
  const ink = dark ? theme.onDark : theme.ink;
  const muted = dark ? theme.onDarkMuted : theme.muted;
  let y = box.y + 0.08;
  let bottom = box.y + box.h - 0.07;
  if (c.title) {
    prims.push(
      text({ x: box.x + 0.15, y, w: inner, h: 0.2 }, [plain(c.title)], 7.5, ink, { bold: true })
    );
    y += 0.21;
  }
  if (c.note) {
    const noteH = Math.min(0.32, textHeight([plain(c.note)], inner, 6.5));
    prims.push(
      text(
        { x: box.x + 0.15, y: bottom - noteH, w: inner, h: noteH },
        [plain(c.note)],
        6.5,
        muted,
        {
          italic: true,
          align: dark ? "left" : "center",
        }
      )
    );
    bottom -= noteH + 0.03;
  }
  const h = Math.max(0.15, bottom - y);
  let body = c.text;
  for (let guard = 0; guard < 40 && body.length > 14; guard++) {
    if (textHeight([plain(body, { bold: true })], inner, MIN_SIZE) <= h) break;
    body = shorten(body, 0.85);
  }
  const size = fitSize([plain(body, { bold: true })], inner, h, dark ? 9 : 12, MIN_SIZE);
  prims.push(
    text({ x: box.x + 0.15, y, w: inner, h }, [plain(body)], size, ink, {
      bold: !dark,
      align: dark ? "left" : "center",
      valign: "middle",
    })
  );
  return prims;
}

/** Table that takes at most `box.h`; returns its shapes and the height used. */
function tablePrims(table: SlideTable, box: Box, theme: DeckTheme): { prims: Prim[]; h: number } {
  const lens = table.headers.map((h, c) =>
    Math.max(h.length, ...table.rows.map((r) => (r[c] ?? "").length))
  );
  const total = lens.reduce((a, b) => a + Math.max(b, 12), 0);
  const colW = lens.map((l) => (box.w * Math.max(l, 12)) / total);
  const PAD_X = 0.16;
  const PAD_Y = 0.1;
  const rowHeights = (size: number) =>
    [table.headers, ...table.rows].map((row, r) =>
      Math.max(
        ...row.map(
          (cell, c) =>
            textHeight([plain(cell || " ", { bold: r === 0 })], colW[c] - PAD_X, size) + PAD_Y
        )
      )
    );
  let size = 6.5;
  let rowH = rowHeights(size);
  for (let s = 10; s >= 6.5; s -= 0.5) {
    const hs = rowHeights(s);
    if (hs.reduce((a, b) => a + b, 0) <= box.h) {
      size = s;
      rowH = hs;
      break;
    }
  }
  const h = rowH.reduce((a, b) => a + b, 0);
  return {
    h,
    prims: [
      {
        kind: "table",
        x: box.x,
        y: box.y,
        w: box.w,
        h,
        table,
        size,
        colW,
        rowH,
        headFill: theme.dark,
        headInk: theme.onDark,
        ink: theme.ink,
        border: theme.cardBorder,
        alt: theme.tableAlt,
      },
    ],
  };
}

function stepsPrims(steps: SlideCard[], box: Box, theme: DeckTheme): Prim[] {
  const ARROW = 0.22;
  const w = (box.w - ARROW * (steps.length - 1)) / steps.length;
  const numbered = steps
    .map((s, i) => ({
      // Headings that already start with their number ("1-bosqich: …", "II bosqich") keep it.
      heading: !s.heading
        ? `${i + 1}-bosqich`
        : /^(\d|[IVX]{1,4}[\s.)-])/.test(s.heading)
          ? s.heading
          : `${i + 1}. ${s.heading}`,
      points: s.points,
    }))
    .map((c) => trimCards([c], ([one]) => cardNeed(one, w, MIN_SIZE) <= box.h)[0]);
  let size = 6.5;
  for (let s = 9.5; s >= 6.5; s -= 0.5) {
    if (numbered.every((c) => cardNeed(c, w, s) <= box.h)) {
      size = s;
      break;
    }
  }
  const prims: Prim[] = [];
  numbered.forEach((card, i) => {
    const x = box.x + i * (w + ARROW);
    prims.push(
      ...cardPrims(
        { x, y: box.y, w, h: box.h },
        card,
        theme.edges[(i + 1) % theme.edges.length],
        theme,
        size
      )
    );
    if (i < numbered.length - 1) {
      prims.push(
        text({ x: x + w, y: box.y, w: ARROW, h: box.h }, [plain("›")], 16, theme.accent, {
          bold: true,
          align: "center",
          valign: "middle",
        })
      );
    }
  });
  return prims;
}

// ---------------------------------------------------------------------------
// Infographics
// ---------------------------------------------------------------------------

/** Strong colours for infographics (the first chart colour is a pale grey meant for "before"). */
function infoColor(theme: DeckTheme, i: number): string {
  const list = theme.chart.slice(1);
  return list[i % list.length];
}

/** White or dark text, whichever reads better on `fill`. */
function inkOn(fill: string, theme: DeckTheme): string {
  const n = parseInt(fill, 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.55 ? theme.ink : "FFFFFF";
}

/** Largest size from `max` down to `min` at which `value` stays on one line of width `w`. */
function oneLineSize(value: string, w: number, max: number, min: number): number {
  for (let s = max; s > min; s -= 1) {
    if (measureLines(plain(value, { bold: true }), w, s) === 1) return s;
  }
  return min;
}

/** Heading line plus a lighter line under it, in one text box, sized to fit `w` x `h`. */
function titledText(
  box: Box,
  heading: string,
  body: string,
  theme: DeckTheme,
  max: number,
  align: Align = "left"
): TextPrim {
  const fit = trimCards([{ heading, points: body ? [body] : [] }], ([c]) => {
    const paras = [plain(c.heading, { bold: true }), ...c.points.map((p) => plain(p))];
    return textHeight(paras, box.w, MIN_SIZE) <= box.h;
  })[0];
  const paras: Para[] = [
    { runs: [{ text: fit.heading, bold: true, color: theme.ink }], spaceAfter: 3 },
    ...fit.points.map((p) => ({ runs: [{ text: p, color: theme.muted }] })),
  ];
  const size = fitSize(paras, box.w, box.h, max, MIN_SIZE);
  return text(box, paras, size, theme.ink, { align });
}

/** Height the stats tiles need in a row `w` wide. */
function statsNeed(stats: SlideStat[], w: number): number {
  const tileW = (w - 0.16 * (stats.length - 1)) / stats.length - 0.34;
  const valueSize = Math.min(...stats.map((st) => oneLineSize(st.value, tileW, 36, 14)));
  const textH = Math.max(
    ...stats.map((st) =>
      textHeight(
        [
          { ...plain(st.label, { bold: true }), spaceAfter: 3 },
          ...(st.note ? [plain(st.note)] : []),
        ],
        tileW,
        11
      )
    )
  );
  return 0.2 + (valueSize / 72) * LINE_SPACING + 0.08 + textH + 0.22;
}

/** Row of big-number tiles: "85%" over what it measures. */
function statsPrims(stats: SlideStat[], box: Box, theme: DeckTheme): Prim[] {
  const gap = 0.16;
  const w = (box.w - gap * (stats.length - 1)) / stats.length;
  const inner = w - 0.34;
  const valueSize = Math.min(
    ...stats.map((st) => oneLineSize(st.value, inner, box.h > 1.6 ? 36 : 28, 14))
  );
  const valueH = (valueSize / 72) * LINE_SPACING + 0.04;
  const prims: Prim[] = [];
  stats.forEach((st, i) => {
    const x = box.x + i * (w + gap);
    const color = infoColor(theme, i);
    const top = box.y + 0.2;
    prims.push(
      {
        kind: "rect",
        x,
        y: box.y,
        w,
        h: box.h,
        fill: theme.card,
        line: theme.cardBorder,
        lineW: 0.75,
        radius: 0.06,
      },
      { kind: "rect", x, y: box.y, w: 0.07, h: box.h, fill: color },
      text({ x: x + 0.2, y: top, w: inner, h: valueH }, [plain(st.value)], valueSize, color, {
        bold: true,
      })
    );
    const y = top + valueH + 0.04;
    prims.push(
      titledText(
        { x: x + 0.2, y, w: inner, h: box.y + box.h - 0.12 - y },
        st.label,
        st.note ?? "",
        theme,
        11
      )
    );
  });
  return prims;
}

/** Horizontal timeline: a line through numbered dots, the date above and the event below. */
function timelinePrims(items: SlideTimelineItem[], area: Box, theme: DeckTheme): Prim[] {
  const n = items.length;
  const colW = area.w / n;
  const inner = colW - 0.14;
  const DOT = 0.34;
  const textW = inner - 0.24;
  // Cards as tall as the fullest one needs, the whole group centred in the area.
  const paras = (it: SlideTimelineItem) => [
    plain(it.title, { bold: true }),
    ...(it.text ? [plain(it.text)] : []),
  ];
  const maxCardH = area.h - 0.62 - DOT / 2 - 0.14;
  let size = MIN_SIZE;
  for (let s = 11; s >= MIN_SIZE; s -= 0.5) {
    if (items.every((it) => textHeight(paras(it), textW, s) + 0.3 <= Math.min(maxCardH, 2.2))) {
      size = s;
      break;
    }
  }
  const cardH = Math.min(
    maxCardH,
    Math.max(1.15, ...items.map((it) => textHeight(paras(it), textW, size) + 0.34))
  );
  const blockH = 0.62 + DOT / 2 + 0.14 + cardH;
  const box = { ...area, y: area.y + Math.max(0, (area.h - blockH) / 2) };
  const lineY = box.y + 0.62;
  const prims: Prim[] = [
    {
      kind: "rect",
      x: box.x + colW / 2,
      y: lineY - 0.02,
      w: box.w - colW,
      h: 0.04,
      fill: theme.cardBorder,
    },
  ];
  const whenSize = Math.min(...items.map((it) => oneLineSize(it.when, inner, 16, 8)));
  items.forEach((it, i) => {
    const cx = box.x + colW * i + colW / 2;
    const x = cx - inner / 2;
    const color = infoColor(theme, i);
    const top = lineY + DOT / 2 + 0.14;
    prims.push(
      text({ x, y: box.y, w: inner, h: 0.38 }, [plain(it.when)], whenSize, color, {
        bold: true,
        align: "center",
        valign: "bottom",
      }),
      {
        kind: "rect",
        x: cx - DOT / 2,
        y: lineY - DOT / 2,
        w: DOT,
        h: DOT,
        fill: color,
        line: theme.light,
        lineW: 2,
        ellipse: true,
      },
      text(
        { x: cx - DOT / 2, y: lineY - DOT / 2, w: DOT, h: DOT },
        [plain(String(i + 1))],
        9.5,
        inkOn(color, theme),
        { bold: true, align: "center", valign: "middle" }
      ),
      {
        kind: "rect",
        x,
        y: top,
        w: inner,
        h: cardH,
        fill: theme.card,
        line: theme.cardBorder,
        lineW: 0.75,
        radius: 0.05,
      },
      { kind: "rect", x, y: top, w: inner, h: 0.05, fill: color },
      titledText(
        { x: x + 0.12, y: top + 0.15, w: textW, h: cardH - 0.25 },
        it.title,
        it.text ?? "",
        theme,
        size,
        "center"
      )
    );
  });
  return prims;
}

/** Two panels side by side with a round "VS" badge between them. */
function comparePrims(cmp: SlideCompare, area: Box, theme: DeckTheme): Prim[] {
  const MID = 0.56;
  const w = (area.w - MID) / 2;
  const HEAD = 0.56;
  const inner = w - 0.4;
  const sides = [cmp.left, cmp.right];
  const colors = [theme.chart[0], infoColor(theme, 0)];
  const maxBody = area.h - HEAD - 0.3;
  const pointsH = (c: SlideCard, sz: number) =>
    textHeight(
      c.points.map((p) => ({ ...pointPara(p), spaceAfter: 8 })),
      inner,
      sz
    );
  const fitted = sides.map(
    (c) =>
      trimCards(
        [{ heading: "", points: c.points }],
        ([one]) => pointsH(one, MIN_SIZE) <= maxBody
      )[0]
  );
  let size = MIN_SIZE;
  for (let sz = 13; sz >= MIN_SIZE; sz -= 0.5) {
    if (fitted.every((c) => pointsH(c, sz) <= maxBody)) {
      size = sz;
      break;
    }
  }
  const bodyH = Math.min(maxBody, Math.max(...fitted.map((c) => pointsH(c, size))) + 0.1);
  const h = Math.max(Math.min(area.h, 2.4), HEAD + bodyH + 0.3);
  const box = { ...area, y: area.y + (area.h - h) / 2, h };
  const prims: Prim[] = [];
  sides.forEach((side, i) => {
    const x = box.x + i * (w + MID);
    const heading = fitShort(side.heading || (i === 0 ? "A" : "B"), inner, HEAD - 0.1, 9, true);
    const ink = inkOn(colors[i], theme);
    prims.push(
      {
        kind: "rect",
        x,
        y: box.y,
        w,
        h: box.h,
        fill: theme.card,
        line: theme.cardBorder,
        lineW: 0.75,
        radius: 0.06,
      },
      { kind: "rect", x, y: box.y, w, h: HEAD, fill: colors[i], radius: 0.06 },
      { kind: "rect", x, y: box.y + HEAD - 0.08, w, h: 0.08, fill: colors[i] },
      text(
        { x: x + 0.2, y: box.y, w: inner, h: HEAD },
        [plain(heading)],
        fitSize([plain(heading, { bold: true })], inner, HEAD - 0.06, 14, 9),
        ink,
        { bold: true, valign: "middle" }
      ),
      text(
        { x: x + 0.2, y: box.y + HEAD + 0.18, w: inner, h: box.h - HEAD - 0.28 },
        fitted[i].points.map((p) => ({ ...pointPara(p), spaceAfter: 8 })),
        size,
        theme.ink,
        { bulletColor: colors[i] === theme.chart[0] ? theme.muted : colors[i] }
      )
    );
  });
  const D = 0.5;
  const cx = box.x + w + MID / 2;
  const cy = box.y + box.h / 2;
  prims.push(
    {
      kind: "rect",
      x: cx - D / 2,
      y: cy - D / 2,
      w: D,
      h: D,
      fill: theme.dark,
      line: theme.light,
      lineW: 3,
      ellipse: true,
    },
    text({ x: cx - D / 2, y: cy - D / 2, w: D, h: D }, [plain("VS")], 11, theme.onDark, {
      bold: true,
      align: "center",
      valign: "middle",
    })
  );
  return prims;
}

/** Levels stacked from a narrow top to a wide base, each explained in a card on the right. */
function pyramidPrims(levels: SlideCard[], box: Box, theme: DeckTheme): Prim[] {
  const n = levels.length;
  const gap = 0.08;
  const h = (box.h - gap * (n - 1)) / n;
  const pyrW = Math.min(4.1, box.w * 0.44);
  const cx = box.x + pyrW / 2;
  const descX = box.x + pyrW + 0.35;
  const descW = box.x + box.w - descX;
  const descInner = descW - 0.3;
  const descs = levels.map((l) => l.points.join(" "));
  const shortDescs = descs.map((d) => (d ? fitShort(d, descInner, h - 0.12, MIN_SIZE) : ""));
  const descSize = Math.min(
    ...shortDescs.map((d) => (d ? fitSize([plain(d)], descInner, h - 0.12, 12, MIN_SIZE) : 12))
  );
  const prims: Prim[] = [];
  levels.forEach((lvl, i) => {
    const y = box.y + i * (h + gap);
    const lw = pyrW * (0.36 + (0.64 * (i + 1)) / n);
    const color = infoColor(theme, i);
    const heading = fitShort(lvl.heading || `${i + 1}-daraja`, lw - 0.24, h - 0.06, 8, true);
    const right = cx + lw / 2;
    prims.push(
      { kind: "rect", x: cx - lw / 2, y, w: lw, h, fill: color, radius: 0.05 },
      text(
        { x: cx - lw / 2 + 0.12, y, w: lw - 0.24, h },
        [plain(heading)],
        fitSize([plain(heading, { bold: true })], lw - 0.24, h - 0.06, 13, 8),
        inkOn(color, theme),
        { bold: true, align: "center", valign: "middle" }
      ),
      {
        kind: "rect",
        x: right + 0.06,
        y: y + h / 2 - 0.012,
        w: descX - right - 0.06,
        h: 0.024,
        fill: color,
      }
    );
    if (shortDescs[i]) {
      prims.push(
        {
          kind: "rect",
          x: descX,
          y,
          w: descW,
          h,
          fill: theme.card,
          line: theme.cardBorder,
          lineW: 0.75,
          radius: 0.05,
        },
        { kind: "rect", x: descX, y, w: 0.06, h, fill: color },
        text({ x: descX + 0.18, y, w: descInner, h }, [plain(shortDescs[i])], descSize, theme.ink, {
          valign: "middle",
        })
      );
    }
  });
  return prims;
}

/** The slide's infographic, if it has one, drawn in `body` with an optional callout under it. */
function infographicSlide(slide: SlideItem, body: Box, prims: Prim[], theme: DeckTheme): boolean {
  const kind = slide.stats
    ? "stats"
    : slide.timeline
      ? "timeline"
      : slide.compare
        ? "compare"
        : slide.pyramid
          ? "pyramid"
          : null;
  if (!kind) return false;
  const calloutH = slide.callout ? 0.85 : 0;
  const cards = (slide.cards ?? []).slice(0, 3);
  let h = body.h - (calloutH ? calloutH + GAP : 0);
  let top = body.y;
  // Stats tiles and the cards under them take what they need, a little more if there is
  // room, and sit centred in the space.
  let cardsBox: Box | null = null;
  if (kind === "stats") {
    const room = h;
    const cardsNeed = cards.length ? rowNeed(cards, body.w, 0.85, 1.9, 9.5) + 0.2 : 0;
    const statH = Math.min(
      room - (cards.length ? cardsNeed + GAP + 0.04 : 0),
      Math.max(1.5, statsNeed(slide.stats!, body.w) + 0.25)
    );
    const cardsH = cards.length ? Math.min(room - statH - GAP - 0.04, cardsNeed + 0.35) : 0;
    const used = statH + (cards.length ? GAP + 0.04 + cardsH : 0);
    top = body.y + Math.max(0, (room - used) / 2);
    if (cards.length) {
      cardsBox = { x: body.x, y: top + statH + GAP + 0.04, w: body.w, h: cardsH };
    }
    h = statH;
  }
  const box = { ...body, y: top, h };
  if (kind === "stats") prims.push(...statsPrims(slide.stats!, box, theme));
  if (kind === "timeline") prims.push(...timelinePrims(slide.timeline!, box, theme));
  if (kind === "compare") prims.push(...comparePrims(slide.compare!, box, theme));
  if (kind === "pyramid") prims.push(...pyramidPrims(slide.pyramid!, box, theme));
  if (cardsBox) prims.push(...rowCards(cards, cardsBox, theme, 2));
  if (slide.callout) {
    prims.push(
      ...calloutPrims(
        { x: body.x, y: BODY_BOTTOM - calloutH, w: body.w, h: calloutH },
        slide.callout,
        theme
      )
    );
  }
  return true;
}

// ---------------------------------------------------------------------------
// Slide layouts
// ---------------------------------------------------------------------------

const BODY_X = 0.28;
const BODY_W = SLIDE_W - BODY_X * 2;
const BODY_BOTTOM = 5.3;

function headerPrims(slide: SlideItem, opts: LayoutOptions): { prims: Prim[]; bodyTop: number } {
  const { theme } = opts;
  const titleW = 8.4;
  const one = [plain(slide.title, { bold: true })];
  let titleSize = 0;
  for (let s = 17; s >= 13; s -= 0.5) {
    if (measureLines(one[0], titleW, s) === 1) {
      titleSize = s;
      break;
    }
  }
  const twoLines = titleSize === 0;
  if (twoLines) titleSize = fitSize(one, titleW, 0.6, 14, 10);
  const barH = twoLines ? 0.95 : 0.7;
  const label = slide.sectionLabel || slide.badge || "";
  const prims: Prim[] = [
    { kind: "rect", x: 0, y: 0, w: SLIDE_W, h: barH, fill: theme.dark },
    { kind: "rect", x: 0, y: barH, w: SLIDE_W, h: 0.035, fill: theme.accent },
  ];
  if (label) {
    prims.push(
      text({ x: BODY_X, y: 0.07, w: 8.4, h: 0.19 }, [plain(label.toUpperCase())], 7, theme.accent, {
        bold: true,
      })
    );
  }
  prims.push(
    text(
      { x: BODY_X, y: label ? 0.27 : 0.12, w: titleW, h: barH - (label ? 0.31 : 0.2) },
      [plain(slide.title)],
      titleSize,
      theme.onDark,
      { bold: true, valign: twoLines ? "middle" : "top" }
    ),
    {
      kind: "rect",
      x: 8.92,
      y: 0.2,
      w: 0.8,
      h: 0.28,
      fill: theme.darkPanel,
      line: theme.accent,
      lineW: 0.75,
      radius: 0.03,
    },
    text(
      { x: 8.92, y: 0.2, w: 0.8, h: 0.28 },
      [plain(`${opts.index + 1} / ${opts.total}`)],
      8,
      theme.onDark,
      { bold: true, align: "center", valign: "middle" }
    )
  );
  let bodyTop = barH + 0.2;
  if (slide.subtitle) {
    const leadSize = fitSize([plain(slide.subtitle)], BODY_W, 0.22, 9, 7);
    prims.push(
      text(
        { x: BODY_X + 0.02, y: barH + 0.1, w: BODY_W, h: 0.22 },
        [plain(slide.subtitle)],
        leadSize,
        theme.muted
      )
    );
    bodyTop = barH + 0.42;
  }
  prims.push({
    kind: "rect",
    x: BODY_X,
    y: SLIDE_H - 0.2,
    w: BODY_W,
    h: 0.012,
    fill: theme.cardBorder,
  });
  return { prims, bodyTop };
}

function contentSlide(slide: SlideItem, opts: LayoutOptions): SlideLayout {
  const { theme } = opts;
  const { prims, bodyTop } = headerPrims(slide, opts);
  const cards = slide.cards ?? [];
  const body: Box = { x: BODY_X, y: bodyTop, w: BODY_W, h: BODY_BOTTOM - bodyTop };
  const CALLOUT_H = 0.92;
  const leftW = 4.12;
  const rightX = BODY_X + leftW + 0.15;
  const rightW = BODY_W - leftW - 0.15;

  if (!slide.table && !slide.steps && !slide.chart && infographicSlide(slide, body, prims, theme)) {
    return { background: theme.light, prims };
  }

  if (slide.table) {
    const below = [...cards.slice(0, 3)];
    const belowH = below.length ? rowNeed(below, body.w, 0.85, 1.6) : 0;
    const calloutH = slide.callout ? 0.8 : 0;
    const maxTableH = body.h - (belowH ? belowH + GAP : 0) - (calloutH ? calloutH + GAP : 0);
    const t = tablePrims(slide.table, { ...body, h: maxTableH }, theme);
    prims.push(...t.prims);
    let y = body.y + t.h + GAP;
    const rest = BODY_BOTTOM - y - (calloutH ? calloutH + GAP : 0);
    if (below.length) {
      prims.push(
        ...rowCards(below, { x: body.x, y, w: body.w, h: Math.max(belowH, rest) }, theme, 1)
      );
      y += Math.max(belowH, rest) + GAP;
    }
    if (slide.callout) {
      prims.push(
        ...calloutPrims(
          { x: body.x, y: BODY_BOTTOM - calloutH, w: body.w, h: calloutH },
          slide.callout,
          theme
        )
      );
    }
    return { background: theme.light, prims };
  }

  if (slide.steps) {
    const calloutH = slide.callout ? 0.85 : 0;
    const below = cards.slice(0, 3);
    const stepsH = below.length
      ? Math.min(1.55, (body.h - calloutH) * 0.45)
      : body.h - calloutH - (calloutH ? GAP : 0);
    prims.push(...stepsPrims(slide.steps, { ...body, h: stepsH }, theme));
    const y = body.y + stepsH + GAP;
    if (below.length) {
      prims.push(
        ...rowCards(
          below,
          { x: body.x, y, w: body.w, h: BODY_BOTTOM - y - (calloutH ? calloutH + GAP : 0) },
          theme,
          4
        )
      );
    }
    if (slide.callout) {
      prims.push(
        ...calloutPrims(
          { x: body.x, y: BODY_BOTTOM - calloutH, w: body.w, h: calloutH },
          slide.callout,
          theme
        )
      );
    }
    return { background: theme.light, prims };
  }

  // Two columns: cards on one side, a chart or photo (with the callout under it) on the other.
  const visual: "chart" | "photo" | null = slide.chart ? "chart" : opts.hasPhoto ? "photo" : null;
  if (visual && cards.length > 0) {
    const photoLeft = visual === "photo" && opts.photoSide === "left";
    const cardsBox: Box = photoLeft
      ? { x: rightX, y: body.y, w: rightW, h: body.h }
      : { x: BODY_X, y: body.y, w: leftW, h: body.h };
    const sideX = photoLeft ? BODY_X : rightX;
    const sideW = photoLeft ? leftW : rightW;
    prims.push(...stackCards(cards.slice(0, 3), cardsBox, theme, 0));
    const visualH = slide.callout ? body.h - CALLOUT_H - GAP : body.h;
    if (visual === "chart" && slide.chart) {
      prims.push(...chartPanel({ x: sideX, y: body.y, w: sideW, h: visualH }, slide.chart, theme));
    } else {
      prims.push({
        kind: "image",
        x: sideX,
        y: body.y,
        w: sideW,
        h: visualH,
        line: theme.cardBorder,
      });
    }
    if (slide.callout) {
      prims.push(
        ...calloutPrims(
          { x: sideX, y: BODY_BOTTOM - CALLOUT_H, w: sideW, h: CALLOUT_H },
          slide.callout,
          theme
        )
      );
    }
    return { background: theme.light, prims };
  }

  // Chart without cards: chart across the slide.
  if (slide.chart) {
    const h = slide.callout ? body.h - CALLOUT_H - GAP : body.h;
    prims.push(...chartPanel({ ...body, h }, slide.chart, theme));
    if (slide.callout) {
      prims.push(
        ...calloutPrims(
          { x: body.x, y: BODY_BOTTOM - CALLOUT_H, w: body.w, h: CALLOUT_H },
          slide.callout,
          theme
        )
      );
    }
    return { background: theme.light, prims };
  }

  // Cards only.
  const h = slide.callout ? body.h - CALLOUT_H - GAP : body.h;
  prims.push(...gridCards(cards, { ...body, h }, theme));
  if (slide.callout) {
    prims.push(
      ...calloutPrims(
        { x: body.x, y: BODY_BOTTOM - CALLOUT_H, w: body.w, h: CALLOUT_H },
        slide.callout,
        theme
      )
    );
  }
  return { background: theme.light, prims };
}

function darkTitle(
  slide: SlideItem,
  theme: DeckTheme,
  box: Box,
  max: number,
  min: number
): { prims: Prim[]; bottom: number } {
  const prims: Prim[] = [];
  let y = box.y;
  const label = slide.sectionLabel || slide.badge;
  if (label) {
    prims.push(
      text({ x: box.x, y, w: box.w, h: 0.22 }, [plain(label.toUpperCase())], 8, theme.accent, {
        bold: true,
      })
    );
    y += 0.28;
  }
  const title = [plain(slide.title, { bold: true })];
  const size = fitSize(title, box.w, box.h - (y - box.y), max, min);
  const h = Math.min(box.h - (y - box.y), textHeight(title, box.w, size) + 0.04);
  prims.push(
    text({ x: box.x, y, w: box.w, h }, [plain(slide.title)], size, theme.onDark, { bold: true })
  );
  return { prims, bottom: y + h };
}

function coverSlide(slide: SlideItem, opts: LayoutOptions): SlideLayout {
  const { theme } = opts;
  const prims: Prim[] = [
    { kind: "rect", x: 0, y: 0, w: SLIDE_W, h: 0.08, fill: theme.accent },
    { kind: "rect", x: 0.38, y: 0.62, w: 0.72, h: 0.04, fill: theme.accent },
  ];
  const photo = opts.hasPhoto;
  const colW = photo ? 3.85 : 8.9;
  const t = darkTitle(
    slide,
    theme,
    { x: 0.42, y: 0.82, w: colW, h: photo ? 2.0 : 1.8 },
    photo ? 26 : 32,
    16
  );
  prims.push(...t.prims);
  let y = t.bottom + 0.12;
  if (slide.subtitle) {
    const sub = fitShort(slide.subtitle, colW, 0.85, 8);
    const size = fitSize([plain(sub)], colW, 0.85, 11, 8);
    prims.push(text({ x: 0.44, y, w: colW, h: 0.85 }, [plain(sub)], size, theme.onDarkMuted));
    y += 0.95;
  }
  const fullCaption = slide.callout?.text || slide.bulletPoints.slice(0, 3).join(" • ");
  if (photo) {
    prims.push({ kind: "image", x: 4.52, y: 0.85, w: 5.17, h: 2.92, line: theme.accent });
  }
  if (fullCaption) {
    const box = photo
      ? { x: 4.52, y: 3.88, w: 5.17, h: 0.72 }
      : { x: 0.42, y: Math.max(y, 3.2), w: 9.2, h: 0.72 };
    const caption = fitShort(fullCaption, box.w - 0.4, box.h - 0.2, 7);
    const size = fitSize([plain(caption)], box.w - 0.4, box.h - 0.2, 9.5, 7);
    prims.push(
      {
        kind: "rect",
        ...box,
        fill: theme.darkPanel,
        line: theme.darkBorder,
        lineW: 0.75,
        radius: 0.04,
      },
      text(
        { x: box.x + 0.2, y: box.y + 0.1, w: box.w - 0.4, h: box.h - 0.2 },
        [plain(caption)],
        size,
        theme.onDarkMuted,
        {
          valign: "middle",
        }
      )
    );
  }
  if (opts.author) {
    const box = { x: photo ? 4.0 : 0.42, y: 4.8, w: photo ? 5.69 : 9.2, h: 0.5 };
    const label = fitShort(opts.author, box.w - 0.3, 0.36, 8);
    const size = fitSize([plain(label)], box.w - 0.3, 0.36, 13, 8);
    prims.push(
      {
        kind: "rect",
        ...box,
        fill: theme.darkPanel,
        line: theme.accent,
        lineW: 0.75,
        radius: 0.03,
      },
      text(
        { x: box.x + 0.15, y: box.y + 0.07, w: box.w - 0.3, h: 0.36 },
        [plain(label)],
        size,
        theme.onDark,
        {
          valign: "middle",
        }
      )
    );
  }
  return { background: theme.dark, prims };
}

function sectionSlide(slide: SlideItem, opts: LayoutOptions): SlideLayout {
  const { theme } = opts;
  const cards = slide.cards ?? [];
  const prims: Prim[] = [{ kind: "rect", x: 0, y: 0, w: SLIDE_W, h: 0.06, fill: theme.accent }];
  if (!opts.hasPhoto) {
    const t = darkTitle(slide, theme, { x: 0.42, y: 0.32, w: 9.1, h: 1.3 }, 26, 16);
    prims.push(...t.prims);
    const top = t.bottom + 0.2;
    const h = slide.callout ? BODY_BOTTOM - top - 0.8 - GAP : BODY_BOTTOM - top;
    prims.push(...gridCards(cards, { x: 0.33, y: top, w: 9.34, h }, theme, 1));
    if (slide.callout) {
      prims.push(
        ...calloutPrims(
          { x: 0.33, y: BODY_BOTTOM - 0.8, w: 9.34, h: 0.8 },
          slide.callout,
          theme,
          true
        )
      );
    }
    return { background: theme.dark, prims };
  }
  const t = darkTitle(slide, theme, { x: 0.42, y: 0.3, w: 4.5, h: 1.05 }, 22, 14);
  prims.push(...t.prims);
  const left = cards.slice(0, 2);
  const bottom = cards.slice(2, 5);
  const bottomH = bottom.length ? rowNeed(bottom, 9.34, 0.95, 1.35) : 0;
  const photoBottom = bottom.length ? BODY_BOTTOM - bottomH - GAP : BODY_BOTTOM;
  prims.push({ kind: "image", x: 5.1, y: 0.3, w: 4.6, h: photoBottom - 0.3, line: theme.accent });
  const leftTop = Math.max(t.bottom + 0.18, 1.3);
  prims.push(
    ...stackCards(left, { x: 0.33, y: leftTop, w: 4.6, h: photoBottom - leftTop }, theme, 1)
  );
  if (bottom.length) {
    prims.push(
      ...rowCards(bottom, { x: 0.33, y: BODY_BOTTOM - bottomH, w: 9.37, h: bottomH }, theme, 3)
    );
  }
  return { background: theme.dark, prims };
}

function closingSlide(slide: SlideItem, opts: LayoutOptions): SlideLayout {
  const { theme } = opts;
  const cards = slide.cards ?? [];
  const prims: Prim[] = [{ kind: "rect", x: 0, y: 0, w: SLIDE_W, h: 0.06, fill: theme.accent }];
  if (cards.length === 0 && !slide.callout) {
    // A plain "thank you" slide: centred title and subtitle.
    const title = [plain(slide.title, { bold: true })];
    const size = fitSize(title, 8.6, 1.6, 36, 18);
    prims.push(
      text({ x: 0.7, y: 1.6, w: 8.6, h: 1.6 }, [plain(slide.title)], size, theme.onDark, {
        bold: true,
        align: "center",
        valign: "bottom",
      }),
      { kind: "rect", x: 4.6, y: 3.35, w: 0.8, h: 0.04, fill: theme.accent }
    );
    if (slide.subtitle) {
      prims.push(
        text({ x: 1.2, y: 3.55, w: 7.6, h: 0.7 }, [plain(slide.subtitle)], 12, theme.onDarkMuted, {
          align: "center",
        })
      );
    }
    return { background: theme.dark, prims };
  }
  const t = darkTitle(slide, theme, { x: 0.42, y: 0.3, w: 9.1, h: 1.0 }, 22, 14);
  prims.push(...t.prims);
  const top = t.bottom + 0.2;
  const calloutH = slide.callout ? 0.78 : 0;
  const avail = BODY_BOTTOM - top - (calloutH ? calloutH + GAP : 0);
  const first = cards.slice(0, 3);
  const rest = cards.slice(3, 5);
  if (rest.length) {
    // Share the height by what each row needs, so neither row is left mostly empty.
    const needFirst = rowNeed(first, 9.34, 0.8, 3, 9);
    const needRest = rowNeed(rest, 9.34, 0.8, 3, 9);
    const share = needFirst / (needFirst + needRest);
    const firstH = (avail - GAP) * Math.min(0.68, Math.max(0.4, share));
    prims.push(...rowCards(first, { x: 0.33, y: top, w: 9.34, h: firstH }, theme, 1));
    prims.push(
      ...rowCards(
        rest,
        { x: 0.33, y: top + firstH + GAP, w: 9.34, h: avail - firstH - GAP },
        theme,
        4
      )
    );
  } else {
    prims.push(...gridCards(first, { x: 0.33, y: top, w: 9.34, h: avail }, theme, 1));
  }
  if (slide.callout) {
    prims.push(
      ...calloutPrims(
        { x: 0.33, y: BODY_BOTTOM - calloutH, w: 9.34, h: calloutH },
        slide.callout,
        theme,
        true
      )
    );
  }
  return { background: theme.dark, prims };
}

export function layoutSlide(slide: SlideItem, opts: LayoutOptions): SlideLayout {
  switch (slide.type) {
    case "title":
      return coverSlide(slide, opts);
    case "section":
      return sectionSlide(slide, opts);
    case "conclusion":
    case "qa":
      return closingSlide(slide, opts);
    default:
      return contentSlide(slide, opts);
  }
}

/** Whether a slide's layout shows its photo (so exports skip loading the rest). */
export function slideUsesPhoto(slide: SlideItem): boolean {
  switch (slide.type) {
    case "title":
    case "section":
      return true;
    case "conclusion":
    case "qa":
      return false;
    default:
      return (
        !slide.table &&
        !slide.steps &&
        !slide.chart &&
        !slide.stats &&
        !slide.timeline &&
        !slide.compare &&
        !slide.pyramid &&
        (slide.cards?.length ?? 0) > 0
      );
  }
}
