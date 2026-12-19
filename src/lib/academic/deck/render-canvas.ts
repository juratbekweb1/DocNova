/**
 * Draws a laid-out slide on a 2D canvas: used for the on-screen preview and
 * for the PDF export, so both look like the .pptx file.
 */
import { drawFittedPhoto } from "@/lib/academic/slide-image-client";
import {
  BULLET_INDENT,
  LINE_SPACING,
  SLIDE_H,
  SLIDE_W,
  layoutSlide,
  type Para,
  type Prim,
} from "./layout";
import type { DeckTheme } from "./theme";
import type { SlideChart, SlideItem } from "./types";

const FONT = "Calibri, Carlito, 'Segoe UI', Roboto, Arial, sans-serif";

type Ctx = CanvasRenderingContext2D;

export interface CanvasSlideOptions {
  index: number;
  total: number;
  theme: DeckTheme;
  author?: string;
  photo: CanvasImageSource | null;
  photoSize?: { width: number; height: number };
  photoSide?: "left" | "right";
}

const hex = (c: string) => `#${c}`;

function font(sizePt: number, ppi: number, bold?: boolean, italic?: boolean) {
  const px = (sizePt / 72) * ppi;
  return `${italic ? "italic " : ""}${bold ? "bold " : ""}${px.toFixed(2)}px ${FONT}`;
}

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

interface Piece {
  text: string;
  bold: boolean;
  italic: boolean;
  color: string;
  width: number;
}

interface Line {
  pieces: Piece[];
  width: number;
}

/** Wraps one paragraph into lines of at most `maxW` px. */
function wrapPara(
  ctx: Ctx,
  para: Para,
  maxW: number,
  size: number,
  ppi: number,
  base: { bold?: boolean; italic?: boolean; color: string }
): Line[] {
  const lines: Line[] = [];
  let cur: Line = { pieces: [], width: 0 };
  const push = () => {
    lines.push(cur);
    cur = { pieces: [], width: 0 };
  };
  for (const run of para.runs) {
    const bold = run.bold ?? base.bold ?? false;
    const italic = run.italic ?? base.italic ?? false;
    const color = run.color ? hex(run.color) : base.color;
    ctx.font = font(size, ppi, bold, italic);
    const space = ctx.measureText(" ").width;
    const words = run.text.split(/(\s+)/).filter((w) => w.length > 0);
    for (const word of words) {
      if (/^\s+$/.test(word)) {
        if (cur.pieces.length) {
          cur.pieces.push({ text: " ", bold, italic, color, width: space });
          cur.width += space;
        }
        continue;
      }
      const w = ctx.measureText(word).width;
      if (cur.width + w > maxW && cur.pieces.length) {
        // Drop the trailing space before breaking.
        const last = cur.pieces[cur.pieces.length - 1];
        if (last?.text === " ") {
          cur.pieces.pop();
          cur.width -= last.width;
        }
        push();
      }
      cur.pieces.push({ text: word, bold, italic, color, width: w });
      cur.width += w;
    }
  }
  push();
  return lines;
}

function drawText(ctx: Ctx, p: Extract<Prim, { kind: "text" }>, ppi: number) {
  const x = p.x * ppi;
  const y = p.y * ppi;
  const w = p.w * ppi;
  const h = p.h * ppi;
  const indent = BULLET_INDENT * ppi;
  const base = { bold: p.bold, italic: p.italic, color: hex(p.color) };

  // Shrink until the text fits (fonts on the device may be wider than estimated).
  let size = p.size;
  let blocks: { para: Para; lines: Line[] }[] = [];
  let total = 0;
  for (;;) {
    blocks = p.paras.map((para) => ({
      para,
      lines: wrapPara(ctx, para, para.bullet ? w - indent : w, size, ppi, base),
    }));
    const lh = (size / 72) * ppi * LINE_SPACING;
    total = blocks.reduce(
      (sum, b) => sum + b.lines.length * lh + ((b.para.spaceAfter ?? 0) / 72) * ppi,
      0
    );
    if (total <= h + 1 || size <= 5) break;
    size -= 0.5;
  }

  const lh = (size / 72) * ppi * LINE_SPACING;
  let cy = y;
  if (p.valign === "middle") cy = y + Math.max(0, (h - total) / 2);
  else if (p.valign === "bottom") cy = y + Math.max(0, h - total);

  ctx.textBaseline = "alphabetic";
  const ascent = (size / 72) * ppi * 0.9;
  for (const { para, lines } of blocks) {
    lines.forEach((line, li) => {
      const left = para.bullet ? x + indent : x;
      const lineW = para.bullet ? w - indent : w;
      let lx = left;
      if (p.align === "center") lx = left + (lineW - line.width) / 2;
      else if (p.align === "right") lx = left + lineW - line.width;
      const baseline = cy + (lh - (size / 72) * ppi) / 2 + ascent;
      if (para.bullet && li === 0) {
        ctx.fillStyle = hex(p.bulletColor ?? p.color);
        const sq = (size / 72) * ppi * 0.32;
        ctx.fillRect(x + 1, baseline - ascent * 0.55 - sq / 2, sq, sq);
      }
      for (const piece of line.pieces) {
        ctx.font = font(size, ppi, piece.bold, piece.italic);
        ctx.fillStyle = piece.color;
        ctx.fillText(piece.text, lx, baseline);
        lx += piece.width;
      }
      cy += lh;
    });
    cy += ((para.spaceAfter ?? 0) / 72) * ppi;
  }
}

/** Short label text cut to `maxW` px with an ellipsis. */
function fitLabel(ctx: Ctx, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t}…`;
}

/** Category label in up to two lines, centred on `cx`. */
function drawCategory(ctx: Ctx, text: string, cx: number, top: number, maxW: number, lh: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  const shown = lines.slice(0, 2);
  if (lines.length > 2) shown[1] = fitLabel(ctx, `${shown[1]} ${lines.slice(2).join(" ")}`, maxW);
  ctx.textAlign = "center";
  shown.forEach((l, i) => ctx.fillText(fitLabel(ctx, l, maxW), cx, top + lh * (i + 1)));
  ctx.textAlign = "left";
}

// ---------------------------------------------------------------------------
// Charts
// ---------------------------------------------------------------------------

function niceMax(max: number): number {
  if (max <= 0) return 1;
  const mag = 10 ** Math.floor(Math.log10(max));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
    if (m * mag >= max) return m * mag;
  }
  return 10 * mag;
}

function fmt(v: number, unit?: string) {
  const n = Number.isInteger(v) ? String(v) : v.toFixed(1);
  return `${n}${unit ?? ""}`;
}

function drawLegend(
  ctx: Ctx,
  chart: SlideChart,
  colors: string[],
  x: number,
  y: number,
  w: number,
  ppi: number,
  ink: string
) {
  ctx.font = font(7, ppi);
  const sw = 0.09 * ppi;
  const items = chart.series.map((s, i) => ({ name: s.name, color: colors[i % colors.length] }));
  const widths = items.map((it) => sw + 6 + ctx.measureText(it.name).width + 14);
  let lx = x + Math.max(0, (w - widths.reduce((a, b) => a + b, 0)) / 2);
  ctx.textBaseline = "middle";
  items.forEach((it, i) => {
    ctx.fillStyle = hex(it.color);
    ctx.fillRect(lx, y - sw / 2, sw, sw);
    ctx.fillStyle = hex(ink);
    ctx.fillText(it.name, lx + sw + 6, y);
    lx += widths[i];
  });
  ctx.textBaseline = "alphabetic";
}

function drawChart(ctx: Ctx, p: Extract<Prim, { kind: "chart" }>, ppi: number) {
  const { chart, colors } = p;
  const x = p.x * ppi;
  const y = p.y * ppi;
  const w = p.w * ppi;
  const h = p.h * ppi;
  const small = (7 / 72) * ppi;

  if (chart.type === "pie") {
    const values = chart.series[0].values;
    const sum = values.reduce((a, b) => a + b, 0) || 1;
    const legendW = Math.min(w * 0.38, 1.9 * ppi);
    const r = Math.min((w - legendW) / 2, h / 2) * 0.88;
    const cx = x + (w - legendW) / 2;
    const cy = y + h / 2;
    let a = -Math.PI / 2;
    values.forEach((v, i) => {
      const da = (v / sum) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a, a + da);
      ctx.closePath();
      ctx.fillStyle = hex(colors[i % colors.length]);
      ctx.fill();
      if (v / sum > 0.04) {
        const mid = a + da / 2;
        ctx.font = font(7.5, ppi, true);
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.fillText(
          `${Math.round((v / sum) * 100)}%`,
          cx + Math.cos(mid) * r * 0.78,
          cy + Math.sin(mid) * r * 0.78 + small / 3
        );
        ctx.textAlign = "left";
      }
      a += da;
    });
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.font = font(7, ppi);
    ctx.textBaseline = "middle";
    const lx = x + w - legendW + 0.1 * ppi;
    const step = Math.min(0.26 * ppi, h / Math.max(1, chart.labels.length));
    const ly0 = cy - (step * (chart.labels.length - 1)) / 2;
    chart.labels.forEach((label, i) => {
      const ly = ly0 + i * step;
      ctx.fillStyle = hex(colors[i % colors.length]);
      ctx.fillRect(lx, ly - 0.045 * ppi, 0.09 * ppi, 0.09 * ppi);
      ctx.fillStyle = hex(p.ink);
      ctx.fillText(fitLabel(ctx, label, legendW - 0.3 * ppi), lx + 0.15 * ppi, ly);
    });
    ctx.textBaseline = "alphabetic";
    return;
  }

  const legend = chart.series.length > 1;
  const top = y + (legend ? 0.28 * ppi : 0.08 * ppi);
  if (legend) drawLegend(ctx, chart, colors, x, y + 0.12 * ppi, w, ppi, p.muted);

  if (chart.type === "radar") {
    const n = chart.labels.length;
    const cx = x + w / 2;
    const cy = top + (y + h - top) / 2;
    const r = Math.min(w * 0.32, (y + h - top) / 2 - small * 1.6);
    const max = niceMax(Math.max(...chart.series.flatMap((s) => s.values)));
    const pt = (i: number, v: number) => {
      const ang = -Math.PI / 2 + (i / n) * Math.PI * 2;
      return [cx + Math.cos(ang) * r * (v / max), cy + Math.sin(ang) * r * (v / max)];
    };
    ctx.strokeStyle = hex(p.grid);
    ctx.lineWidth = 1;
    for (let ring = 1; ring <= 5; ring++) {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const [px, py] = pt(i % n, (max * ring) / 5);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.font = font(7, ppi);
    ctx.fillStyle = hex(p.ink);
    chart.labels.forEach((label, i) => {
      const [px, py] = pt(i, max * 1.16);
      ctx.textAlign = Math.abs(px - cx) < 4 ? "center" : px > cx ? "left" : "right";
      ctx.fillText(fitLabel(ctx, label, w * 0.22), px, py + small / 3);
    });
    ctx.textAlign = "left";
    chart.series.forEach((s, si) => {
      const color = hex(colors[si % colors.length]);
      ctx.beginPath();
      s.values.forEach((v, i) => {
        const [px, py] = pt(i, v);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = color;
      s.values.forEach((v, i) => {
        const [px, py] = pt(i, v);
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    });
    return;
  }

  // Axis charts: bar, stacked, line.
  const stacked = chart.type === "stacked";
  const sums = chart.labels.map((_, i) => chart.series.reduce((a, s) => a + (s.values[i] ?? 0), 0));
  const percentStack = stacked && sums.every((v) => v > 95 && v <= 101);
  const rawMax = stacked ? Math.max(...sums) : Math.max(...chart.series.flatMap((s) => s.values));
  const max = percentStack ? 100 : niceMax(rawMax);
  const minVal = stacked ? 0 : Math.min(0, ...chart.series.flatMap((s) => s.values));
  const range = max - minVal || 1;

  ctx.font = font(7, ppi);
  const axisW = ctx.measureText(fmt(max)).width + 0.1 * ppi;
  const plotX = x + axisW;
  const plotW = w - axisW - 0.05 * ppi;
  const catH = small * LINE_SPACING * 2 + 4;
  const plotTop = top + small;
  const plotH = y + h - catH - plotTop;
  const yOf = (v: number) => plotTop + plotH - ((v - minVal) / range) * plotH;

  ctx.strokeStyle = hex(p.grid);
  ctx.lineWidth = 1;
  ctx.fillStyle = hex(p.muted);
  ctx.textAlign = "right";
  for (let g = 0; g <= 5; g++) {
    const v = minVal + (range * g) / 5;
    const gy = yOf(v);
    ctx.beginPath();
    ctx.moveTo(plotX, gy);
    ctx.lineTo(plotX + plotW, gy);
    ctx.stroke();
    ctx.fillText(fmt(Math.round(v * 10) / 10), plotX - 4, gy + small / 3);
  }
  ctx.textAlign = "left";

  const n = chart.labels.length;
  const slot = plotW / n;
  ctx.fillStyle = hex(p.ink);
  chart.labels.forEach((label, i) => {
    ctx.font = font(7, ppi);
    ctx.fillStyle = hex(p.ink);
    drawCategory(
      ctx,
      label,
      plotX + slot * (i + 0.5),
      plotTop + plotH,
      slot - 4,
      small * LINE_SPACING
    );
  });

  if (chart.type === "line") {
    const single = chart.series.length === 1;
    chart.series.forEach((s, si) => {
      const color = hex(colors[si % colors.length]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      s.values.forEach((v, i) => {
        const px = plotX + slot * (i + 0.5);
        if (i === 0) ctx.moveTo(px, yOf(v));
        else ctx.lineTo(px, yOf(v));
      });
      ctx.stroke();
      s.values.forEach((v, i) => {
        const px = plotX + slot * (i + 0.5);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, yOf(v), 3, 0, Math.PI * 2);
        ctx.fill();
        if (single) {
          ctx.font = font(7, ppi);
          ctx.fillStyle = hex(p.ink);
          ctx.textAlign = "center";
          ctx.fillText(fmt(v, chart.unit), px, yOf(v) - 6);
          ctx.textAlign = "left";
        }
      });
    });
    return;
  }

  const groupW = slot * (chart.series.length > 1 && !stacked ? 0.7 : 0.55);
  chart.labels.forEach((_, i) => {
    const gx = plotX + slot * i + (slot - groupW) / 2;
    if (stacked) {
      let acc = 0;
      chart.series.forEach((s, si) => {
        const v = s.values[i] ?? 0;
        const y0 = yOf(acc);
        const y1 = yOf(acc + v);
        ctx.fillStyle = hex(colors[si % colors.length]);
        ctx.fillRect(gx, y1, groupW, y0 - y1);
        if (y0 - y1 > small * 1.4) {
          ctx.font = font(7, ppi);
          ctx.fillStyle = "#FFFFFF";
          ctx.textAlign = "center";
          ctx.fillText(fmt(v, chart.unit), gx + groupW / 2, (y0 + y1) / 2 + small / 3);
          ctx.textAlign = "left";
        }
        acc += v;
      });
      return;
    }
    const bw = groupW / chart.series.length;
    chart.series.forEach((s, si) => {
      const v = s.values[i] ?? 0;
      const bx = gx + si * bw;
      const y0 = yOf(Math.max(0, v));
      const y1 = yOf(Math.min(0, v));
      ctx.fillStyle = hex(colors[si % colors.length]);
      ctx.fillRect(bx + 1, y0, bw - 2, y1 - y0);
      ctx.font = font(7, ppi, true);
      ctx.fillStyle = hex(p.ink);
      ctx.textAlign = "center";
      ctx.fillText(fmt(v, chart.unit), bx + bw / 2, y0 - 4);
      ctx.textAlign = "left";
    });
  });
}

// ---------------------------------------------------------------------------
// Table, image, slide
// ---------------------------------------------------------------------------

function drawTable(ctx: Ctx, p: Extract<Prim, { kind: "table" }>, ppi: number) {
  let cy = p.y * ppi;
  [p.table.headers, ...p.table.rows].forEach((row, r) => {
    const rh = p.rowH[r] * ppi;
    let cx = p.x * ppi;
    row.forEach((cell, c) => {
      const cw = p.colW[c] * ppi;
      ctx.fillStyle = hex(r === 0 ? p.headFill : r % 2 === 0 ? p.alt : "FFFFFF");
      ctx.fillRect(cx, cy, cw, rh);
      ctx.strokeStyle = hex(p.border);
      ctx.lineWidth = 1;
      ctx.strokeRect(cx, cy, cw, rh);
      drawText(
        ctx,
        {
          kind: "text",
          x: (cx + 0.08 * ppi) / ppi,
          y: cy / ppi,
          w: (cw - 0.16 * ppi) / ppi,
          h: rh / ppi,
          paras: [{ runs: [{ text: cell }] }],
          size: p.size,
          color: r === 0 ? p.headInk : p.ink,
          bold: r === 0,
          valign: "middle",
        },
        ppi
      );
      cx += cw;
    });
    cy += rh;
  });
}

function drawImage(
  ctx: Ctx,
  p: Extract<Prim, { kind: "image" }>,
  ppi: number,
  photo: CanvasImageSource | null,
  size: { width: number; height: number } | undefined
) {
  if (!photo || !size) return;
  const x = p.x * ppi;
  const y = p.y * ppi;
  const w = p.w * ppi;
  const h = p.h * ppi;
  // Photos fill the box; a table or diagram that would lose its edges is shown whole.
  drawFittedPhoto(ctx, photo, size.width, size.height, x, y, w, h);
  if (p.line) {
    ctx.strokeStyle = hex(p.line);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
  }
}

/** Draws one slide filling the canvas (which should be 16:9). */
export function drawSlide(ctx: Ctx, slide: SlideItem, opts: CanvasSlideOptions): void {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const ppi = W / SLIDE_W;
  const layout = layoutSlide(slide, {
    index: opts.index,
    total: opts.total,
    theme: opts.theme,
    author: opts.author,
    hasPhoto: Boolean(opts.photo),
    photoSide: opts.photoSide,
  });
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = hex(layout.background);
  ctx.fillRect(0, 0, W, Math.max(H, SLIDE_H * ppi));
  for (const p of layout.prims) {
    switch (p.kind) {
      case "rect": {
        const x = p.x * ppi;
        const y = p.y * ppi;
        const w = p.w * ppi;
        const h = p.h * ppi;
        if (p.ellipse) {
          ctx.beginPath();
          ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        } else {
          roundRectPath(ctx, x, y, w, h, (p.radius ?? 0) * ppi);
        }
        if (p.fill) {
          ctx.fillStyle = hex(p.fill);
          ctx.fill();
        }
        if (p.line) {
          ctx.strokeStyle = hex(p.line);
          ctx.lineWidth = Math.max(1, ((p.lineW ?? 0.75) / 72) * ppi);
          ctx.stroke();
        }
        break;
      }
      case "text":
        drawText(ctx, p, ppi);
        break;
      case "image":
        drawImage(ctx, p, ppi, opts.photo, opts.photoSize);
        break;
      case "chart":
        drawChart(ctx, p, ppi);
        break;
      case "table":
        drawTable(ctx, p, ppi);
        break;
    }
  }
  ctx.restore();
}
