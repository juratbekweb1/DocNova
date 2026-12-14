/**
 * Turns the AI's raw JSON for one slide into a safe SlideItem: drops wrong
 * types, trims long text, caps list lengths and fixes chart data so the
 * layout never receives something it cannot draw.
 */
import type {
  SlideCallout,
  SlideCompare,
  SlideCard,
  SlideChart,
  SlideChartType,
  SlideItem,
  SlideKind,
  SlideStat,
  SlideTable,
  SlideTimelineItem,
} from "./types";

const KINDS: SlideKind[] = [
  "title",
  "section",
  "content",
  "conclusion",
  "qa",
  "problem",
  "goals",
  "methodology",
  "comparison",
  "roadmap",
];
const CHART_TYPES: SlideChartType[] = ["bar", "stacked", "line", "pie", "radar"];

export const LIMITS = {
  title: 110,
  subtitle: 200,
  label: 70,
  heading: 70,
  point: 170,
  cards: 5,
  points: 4,
  steps: 4,
  chartLabels: 8,
  chartSeries: 3,
  chartLabel: 28,
  tableCols: 4,
  tableRows: 6,
  tableCell: 110,
  calloutText: 240,
  stats: 4,
  statValue: 12,
  statLabel: 60,
  timeline: 6,
  pyramid: 5,
  note: 150,
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Single-line, trimmed text cut at a word boundary; "" for non-strings. */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string" && typeof value !== "number") return "";
  const text = String(value).replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.–-]+$/, "")}…`;
}

function cleanList(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => cleanText(v, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function cleanCards(value: unknown, maxCards: number): SlideCard[] {
  if (!Array.isArray(value)) return [];
  const cards: SlideCard[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) continue;
    const heading = cleanText(raw.heading ?? raw.title, LIMITS.heading);
    const points = cleanList(raw.points ?? raw.items ?? raw.bullets, LIMITS.points, LIMITS.point);
    if (!heading && points.length === 0) continue;
    cards.push({ heading, points });
    if (cards.length >= maxCards) break;
  }
  return cards;
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const n = Number(value.replace(",", ".").replace(/[^0-9.eE+-]/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function cleanChart(value: unknown): SlideChart | undefined {
  if (!isRecord(value)) return undefined;
  const type = CHART_TYPES.includes(value.type as SlideChartType)
    ? (value.type as SlideChartType)
    : "bar";
  const labels = cleanList(value.labels, LIMITS.chartLabels, LIMITS.chartLabel);
  if (labels.length < 2) return undefined;

  const rawSeries = Array.isArray(value.series) ? value.series : [];
  const series = rawSeries
    .filter(isRecord)
    .map((s, i) => {
      const values = (Array.isArray(s.values) ? s.values : [])
        .slice(0, labels.length)
        .map((v) => toNumber(v) ?? 0)
        .map((v) => Math.round(v * 100) / 100);
      while (values.length < labels.length) values.push(0);
      return { name: cleanText(s.name, 40) || `Qator ${i + 1}`, values };
    })
    .filter((s) => s.values.some((v) => v !== 0))
    .slice(0, type === "pie" ? 1 : LIMITS.chartSeries);
  if (series.length === 0) return undefined;
  // Pie slices and percentage stacks cannot show negative parts.
  if (type === "pie" || type === "stacked") {
    for (const s of series) s.values = s.values.map((v) => Math.max(0, v));
  }

  return {
    type,
    title: cleanText(value.title, 80) || "Ko‘rsatkichlar",
    caption: cleanText(value.caption, 120) || undefined,
    labels,
    series,
    unit: cleanText(value.unit, 6) || undefined,
  };
}

function cleanTable(value: unknown): SlideTable | undefined {
  if (!isRecord(value)) return undefined;
  const headers = cleanList(value.headers, LIMITS.tableCols, 40);
  if (headers.length < 2) return undefined;
  const rows = (Array.isArray(value.rows) ? value.rows : [])
    .filter(Array.isArray)
    .map((row) => {
      const cells = (row as unknown[])
        .slice(0, headers.length)
        .map((c) => cleanText(c, LIMITS.tableCell));
      while (cells.length < headers.length) cells.push("");
      return cells;
    })
    .filter((cells) => cells.some(Boolean))
    .slice(0, LIMITS.tableRows);
  if (rows.length === 0) return undefined;
  return { headers, rows };
}

function cleanStats(value: unknown): SlideStat[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const stats = value
    .filter(isRecord)
    .map((s) => ({
      value: cleanText(s.value ?? s.number, LIMITS.statValue),
      label: cleanText(s.label ?? s.title, LIMITS.statLabel),
      note: cleanText(s.note ?? s.text, 90) || undefined,
    }))
    .filter((s) => s.value && s.label)
    .slice(0, LIMITS.stats);
  return stats.length >= 2 ? stats : undefined;
}

function cleanTimeline(value: unknown): SlideTimelineItem[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value
    .filter(isRecord)
    .map((t) => ({
      when: cleanText(t.when ?? t.year ?? t.date, 14),
      title: cleanText(t.title ?? t.heading, 50),
      text: cleanText(t.text ?? t.note, 110) || undefined,
    }))
    .filter((t) => t.when && t.title)
    .slice(0, LIMITS.timeline);
  return items.length >= 3 ? items : undefined;
}

function cleanCompare(value: unknown): SlideCompare | undefined {
  if (!isRecord(value)) return undefined;
  const [left] = cleanCards([value.left], 1);
  const [right] = cleanCards([value.right], 1);
  return left && right ? { left, right } : undefined;
}

function cleanCallout(value: unknown): SlideCallout | undefined {
  if (!isRecord(value)) return undefined;
  const text = cleanText(value.text ?? value.formula, LIMITS.calloutText);
  if (!text) return undefined;
  return {
    title: cleanText(value.title, LIMITS.heading),
    text,
    note: cleanText(value.note, LIMITS.note) || undefined,
  };
}

/**
 * Normalises one raw slide. `index` is 0-based; `total` lets the last slide
 * default to a conclusion.
 */
export function normalizeSlide(raw: unknown, index: number, total: number): SlideItem {
  const s = isRecord(raw) ? raw : {};
  let type: SlideKind = KINDS.includes(s.type as SlideKind) ? (s.type as SlideKind) : "content";
  if (index === 0) type = "title";

  const bulletPoints = cleanList(s.bulletPoints, 6, LIMITS.point);
  let cards = cleanCards(s.cards, LIMITS.cards);
  const steps = cleanCards(s.steps, LIMITS.steps);
  // A slide with nothing in cards still shows its bullet points, as one card.
  if (cards.length === 0 && steps.length === 0 && bulletPoints.length > 0 && type !== "title") {
    cards = [{ heading: "", points: bulletPoints.slice(0, LIMITS.points) }];
  }

  const speakerNotes =
    typeof s.speakerNotes === "string" && s.speakerNotes.trim()
      ? s.speakerNotes.trim().slice(0, 3000)
      : "";

  const slide: SlideItem = {
    slideNumber: index + 1,
    type,
    title: cleanText(s.title, LIMITS.title) || `Slayd ${index + 1}`,
    subtitle: cleanText(s.subtitle ?? s.lead, LIMITS.subtitle) || undefined,
    sectionLabel: cleanText(s.sectionLabel, LIMITS.label) || undefined,
    badge: cleanText(s.badge, 40) || undefined,
    bulletPoints:
      bulletPoints.length > 0
        ? bulletPoints
        : [...cards, ...steps].flatMap((c) => c.heading || c.points[0] || []).slice(0, 4),
    cards: cards.length > 0 ? cards : undefined,
    steps: steps.length >= 2 ? steps : undefined,
    chart: cleanChart(s.chart),
    table: cleanTable(s.table),
    stats: cleanStats(s.stats),
    timeline: cleanTimeline(s.timeline),
    compare: cleanCompare(s.compare),
    pyramid: (() => {
      const levels = cleanCards(s.pyramid, LIMITS.pyramid);
      return levels.length >= 3 ? levels : undefined;
    })(),
    callout: cleanCallout(s.callout),
    speakerNotes,
    highlightMetric: cleanText(s.highlightMetric, 40) || undefined,
    imageQuery: cleanText(s.imageQuery, 80) || undefined,
  };
  if (index === total - 1 && total > 2 && slide.type === "content") slide.type = "conclusion";
  return slide;
}

/** Cards as editable text: a heading line, then one "- point" line per point; blank line between cards. */
export function cardsToText(cards: SlideCard[] | undefined): string {
  return (cards ?? [])
    .map((c) => [c.heading, ...c.points.map((p) => `- ${p}`)].filter(Boolean).join("\n"))
    .join("\n\n");
}

/** Inverse of cardsToText. Lines starting with "-", "•" or "*" are points. */
export function textToCards(text: string): SlideCard[] {
  return text
    .split(/\n\s*\n/)
    .map((block) => {
      const lines = block
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const points: string[] = [];
      let heading = "";
      for (const line of lines) {
        const m = line.match(/^[-•*]\s*(.+)$/);
        if (m) points.push(m[1].trim());
        else if (!heading && points.length === 0) heading = line;
        else points.push(line);
      }
      return {
        heading: cleanText(heading, LIMITS.heading),
        points: points.map((p) => cleanText(p, LIMITS.point)).slice(0, LIMITS.points),
      };
    })
    .filter((c) => c.heading || c.points.length > 0)
    .slice(0, LIMITS.cards);
}
