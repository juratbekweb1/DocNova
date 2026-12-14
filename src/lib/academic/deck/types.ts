/**
 * Content model of a generated presentation slide.
 *
 * The AI fills these fields; `layoutSlide` turns them into positioned shapes,
 * which the PPTX, PDF and on-screen renderers all draw the same way.
 */
import type { SlideImage } from "@/lib/academic/slide-images";

/** How a slide is laid out. Old decks may still carry the legacy content types. */
export type SlideKind =
  | "title"
  | "section"
  | "content"
  | "conclusion"
  | "qa"
  // legacy values from the first generator; drawn as "content"
  | "problem"
  | "goals"
  | "methodology"
  | "comparison"
  | "roadmap";

/** A white card with a coloured edge: a heading and 1-4 short points. */
export interface SlideCard {
  heading: string;
  /** "Key term: explanation" points draw the key term in bold. */
  points: string[];
}

export type SlideChartType = "bar" | "stacked" | "line" | "pie" | "radar";

export interface SlideChartSeries {
  name: string;
  values: number[];
}

export interface SlideChart {
  type: SlideChartType;
  title: string;
  /** Small grey line under the chart title (units, sample, source). */
  caption?: string;
  labels: string[];
  series: SlideChartSeries[];
  /** Appended to value labels, e.g. "%". */
  unit?: string;
}

export interface SlideTable {
  headers: string[];
  rows: string[][];
}

/** Light-blue box: a formula, model or key conclusion with a small note. */
export interface SlideCallout {
  title: string;
  text: string;
  note?: string;
}

export interface SlideItem {
  slideNumber: number;
  type: SlideKind;
  title: string;
  /** One-line lead under the header (content slides) or the cover description. */
  subtitle?: string;
  /** Small caps label above the title, e.g. "I BOB | NAZARIY ASOSLAR". */
  sectionLabel?: string;
  badge?: string;
  bulletPoints: string[];
  cards?: SlideCard[];
  /** Process slides: 3-4 steps drawn left to right with arrows. */
  steps?: SlideCard[];
  chart?: SlideChart;
  table?: SlideTable;
  callout?: SlideCallout;
  speakerNotes: string;
  highlightMetric?: string;
  /** Short English search phrase for the slide photo (written by the AI). */
  imageQuery?: string;
  /** Topic-matching photo; missing when none was found. */
  image?: SlideImage;
}

export type PresentationStyle = "academic" | "modern" | "minimalist";
