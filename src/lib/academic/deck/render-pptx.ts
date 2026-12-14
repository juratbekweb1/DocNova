/**
 * Writes laid-out slides into a pptxgenjs presentation: real text boxes,
 * native (editable) charts and tables, so students can still change the deck
 * in PowerPoint or Google Slides.
 */
import type PptxGenJS from "pptxgenjs";
import { layoutSlide, type Prim } from "./layout";
import type { DeckTheme } from "./theme";
import type { SlideChart, SlideItem } from "./types";

const FONT = "Calibri";

type PptxSlide = ReturnType<PptxGenJS["addSlide"]>;

export interface PptxDeckOptions {
  theme: DeckTheme;
  author?: string;
  /** Photo per slide as a JPEG/PNG data URL, already cropped to the layout's box; null when none. */
  photos: (string | null)[];
  photoSide?: (slide: SlideItem) => "left" | "right";
}

/** Number format for value labels: no stray decimal separator on whole numbers. */
export function valueFormat(chart: SlideChart): string {
  const unit = chart.unit?.replace(/"/g, "") ?? "";
  const whole = chart.series.every((s) => s.values.every((v) => Number.isInteger(v)));
  const base = whole ? "0" : "0.0";
  return unit ? `${base}"${unit}"` : base;
}

/** Stacks that add up to about 100 get a fixed 0–100 axis. */
function isPercentStack(chart: SlideChart): boolean {
  return chart.labels.every((_, i) => {
    const sum = chart.series.reduce((a, s) => a + (s.values[i] ?? 0), 0);
    return sum > 95 && sum <= 101;
  });
}

function addChart(pres: PptxGenJS, slide: PptxSlide, p: Extract<Prim, { kind: "chart" }>) {
  const { chart } = p;
  const data = chart.series.map((s) => ({ name: s.name, labels: chart.labels, values: s.values }));
  const multi = chart.series.length > 1;
  const common = {
    x: p.x,
    y: p.y,
    w: p.w,
    h: p.h,
    chartColors: p.colors,
    showLegend: multi || chart.type === "pie",
    legendPos: chart.type === "pie" ? ("r" as const) : ("t" as const),
    legendFontSize: 7,
    legendFontFace: FONT,
    legendColor: p.muted,
    catAxisLabelFontSize: 7,
    catAxisLabelFontFace: FONT,
    catAxisLabelColor: p.ink,
    valAxisLabelFontSize: 7,
    valAxisLabelFontFace: FONT,
    valAxisLabelColor: p.muted,
    valGridLine: { color: p.grid, size: 0.5 },
    catAxisLineShow: true,
    catAxisLineColor: p.grid,
    valAxisLineShow: false,
    dataLabelFontSize: 7,
    dataLabelFontFace: FONT,
    dataLabelColor: p.ink,
    dataLabelFormatCode: valueFormat(chart),
  };

  switch (chart.type) {
    case "pie":
      slide.addChart(pres.ChartType.doughnut, data, {
        ...common,
        holeSize: 55,
        showPercent: true,
        showValue: false,
        dataLabelColor: "FFFFFF",
        dataLabelFormatCode: "0%",
      });
      return;
    case "line":
      slide.addChart(pres.ChartType.line, data, {
        ...common,
        lineSize: 2,
        lineDataSymbol: "circle",
        lineDataSymbolSize: 5,
        showValue: chart.labels.length <= 8 && !multi,
        dataLabelPosition: "t",
      });
      return;
    case "radar":
      slide.addChart(pres.ChartType.radar, data, {
        ...common,
        radarStyle: "marker",
        lineSize: 2,
        showValue: false,
      });
      return;
    case "stacked":
      slide.addChart(pres.ChartType.bar, data, {
        ...common,
        barDir: "col",
        barGrouping: "stacked",
        ...(isPercentStack(chart) ? { valAxisMaxVal: 100, valAxisMinVal: 0 } : {}),
        barGapWidthPct: 55,
        showValue: true,
        dataLabelColor: "FFFFFF",
        dataLabelPosition: "ctr",
        showLegend: true,
      });
      return;
    default:
      slide.addChart(pres.ChartType.bar, data, {
        ...common,
        barDir: "col",
        barGapWidthPct: multi ? 70 : 90,
        showValue: true,
        dataLabelPosition: "outEnd",
      });
  }
}

function addPrim(pres: PptxGenJS, slide: PptxSlide, p: Prim, photo: string | null, alt: string) {
  switch (p.kind) {
    case "rect": {
      const radius = p.radius ?? 0;
      const shape = p.ellipse
        ? pres.ShapeType.ellipse
        : radius > 0
          ? pres.ShapeType.roundRect
          : pres.ShapeType.rect;
      slide.addShape(shape, {
        x: p.x,
        y: p.y,
        w: p.w,
        h: p.h,
        fill: p.fill ? { color: p.fill } : { type: "none" },
        line: p.line ? { color: p.line, width: p.lineW ?? 0.75 } : { type: "none" },
        ...(radius > 0 && !p.ellipse ? { rectRadius: radius } : {}),
      });
      return;
    }
    case "text": {
      const runs: PptxGenJS.TextProps[] = [];
      p.paras.forEach((para, pi) => {
        para.runs.forEach((run, ri) => {
          runs.push({
            text: run.text,
            options: {
              bold: run.bold ?? p.bold,
              italic: run.italic ?? p.italic,
              color: run.color ?? p.color,
              ...(ri === 0 && para.bullet
                ? { bullet: { characterCode: "25AA", indent: Math.round(p.size * 1.1) } }
                : {}),
              ...(ri === 0 && para.spaceAfter ? { paraSpaceAfter: para.spaceAfter } : {}),
              breakLine: ri === para.runs.length - 1 && pi < p.paras.length - 1,
            },
          });
        });
      });
      slide.addText(runs, {
        x: p.x,
        y: p.y,
        w: p.w,
        h: p.h,
        fontFace: FONT,
        fontSize: p.size,
        color: p.color,
        align: p.align ?? "left",
        valign: p.valign ?? "top",
        margin: 0,
        lineSpacingMultiple: 1,
        wrap: true,
      });
      return;
    }
    case "image":
      if (!photo) return;
      slide.addImage({ data: photo, x: p.x, y: p.y, w: p.w, h: p.h, altText: alt });
      if (p.line) {
        slide.addShape(pres.ShapeType.rect, {
          x: p.x,
          y: p.y,
          w: p.w,
          h: p.h,
          fill: { type: "none" },
          line: { color: p.line, width: 1 },
        });
      }
      return;
    case "chart":
      addChart(pres, slide, p);
      return;
    case "table": {
      const rows: PptxGenJS.TableRow[] = [p.table.headers, ...p.table.rows].map((row, r) =>
        row.map((cell) => ({
          text: cell,
          options: {
            bold: r === 0 || undefined,
            color: r === 0 ? p.headInk : p.ink,
            fill: { color: r === 0 ? p.headFill : r % 2 === 0 ? p.alt : "FFFFFF" },
          },
        }))
      );
      slide.addTable(rows, {
        x: p.x,
        y: p.y,
        w: p.w,
        colW: p.colW,
        rowH: p.rowH,
        fontFace: FONT,
        fontSize: p.size,
        valign: "middle",
        margin: [0.04, 0.08, 0.04, 0.08],
        border: { type: "solid", pt: 0.5, color: p.border },
      });
      return;
    }
  }
}

/** Adds every slide of the deck to `pres` (16:9). */
export function writeDeck(pres: PptxGenJS, slides: SlideItem[], opts: PptxDeckOptions): void {
  pres.layout = "LAYOUT_16x9";
  slides.forEach((s, index) => {
    const photo = opts.photos[index] ?? null;
    const layout = layoutSlide(s, {
      index,
      total: slides.length,
      theme: opts.theme,
      author: opts.author,
      hasPhoto: Boolean(photo),
      photoSide: opts.photoSide?.(s),
    });
    const slide = pres.addSlide();
    slide.background = { color: layout.background };
    for (const prim of layout.prims) addPrim(pres, slide, prim, photo, s.title);
    if (s.speakerNotes) slide.addNotes(s.speakerNotes);
  });
}
