/**
 * Chart colors for the dark control center. Validated with the dataviz palette checker against
 * the card surface #0f172a (dark mode): lightness band, chroma, CVD and contrast all pass.
 */
export const CHART = {
  surface: "#0f172a",
  /** Single-series marks: electric blue. */
  series1: "#338ced",
  series2: "#e76624",
  series3: "#00a888",
  grid: "rgba(148, 163, 184, 0.14)",
  axisText: "#94a3b8",
} as const;

/** Fixed order: FREE, PRO, PREMIUM always take the same color, whatever the counts. */
export const PLAN_COLORS: Record<string, string> = {
  FREE: CHART.series1,
  PRO: CHART.series2,
  PREMIUM: CHART.series3,
};
