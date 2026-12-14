import type { PresentationStyle } from "./types";

/** Hex colours without "#", as pptxgenjs expects them. */
export interface DeckTheme {
  /** Cover, section and closing slides; the header bar of content slides. */
  dark: string;
  darkPanel: string;
  darkBorder: string;
  /** Top bar, labels, badge border. */
  accent: string;
  /** Background of content slides. */
  light: string;
  card: string;
  cardBorder: string;
  ink: string;
  muted: string;
  onDark: string;
  onDarkMuted: string;
  calloutBg: string;
  calloutBorder: string;
  tableAlt: string;
  /** Left edge colours of cards, used in turn. */
  edges: string[];
  /** Chart series / pie slice colours. */
  chart: string[];
}

const BASE = {
  light: "F2F5F9",
  card: "FFFFFF",
  cardBorder: "D8E0EA",
  ink: "0F172A",
  muted: "475569",
  onDark: "FFFFFF",
  onDarkMuted: "CBD5E1",
  calloutBg: "E0F2FE",
  calloutBorder: "7DD3FC",
  tableAlt: "F1F5F9",
};

const THEMES: Record<PresentationStyle, DeckTheme> = {
  academic: {
    ...BASE,
    dark: "0B1F3A",
    darkPanel: "132B4D",
    darkBorder: "2A4A73",
    accent: "0EA5E9",
    edges: ["E5484D", "0EA5E9", "10B981", "F59E0B", "8B5CF6", "14B8A6"],
    chart: ["94A3B8", "0EA5E9", "0B1F3A", "F59E0B", "10B981", "8B5CF6", "E5484D", "14B8A6"],
  },
  modern: {
    ...BASE,
    dark: "1E1B4B",
    darkPanel: "2B2770",
    darkBorder: "4338CA",
    accent: "22D3EE",
    calloutBg: "E0E7FF",
    calloutBorder: "A5B4FC",
    edges: ["F43F5E", "6366F1", "10B981", "F59E0B", "22D3EE", "1E1B4B"],
    chart: ["A5B4FC", "6366F1", "22D3EE", "F59E0B", "10B981", "F43F5E", "1E1B4B", "8B5CF6"],
  },
  minimalist: {
    ...BASE,
    dark: "18181B",
    darkPanel: "27272A",
    darkBorder: "52525B",
    accent: "34D399",
    calloutBg: "ECFDF5",
    calloutBorder: "6EE7B7",
    edges: ["18181B", "10B981", "71717A", "34D399", "3F3F46", "A1A1AA"],
    chart: ["A1A1AA", "10B981", "18181B", "34D399", "71717A", "6EE7B7", "3F3F46", "D4D4D8"],
  },
};

export function deckTheme(style: PresentationStyle | string | undefined): DeckTheme {
  return THEMES[style as PresentationStyle] ?? THEMES.academic;
}
