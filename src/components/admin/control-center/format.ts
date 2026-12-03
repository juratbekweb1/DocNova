/**
 * Number formatting shared by server and client components. Hand-rolled rather than
 * Intl("uz-UZ") so the server render and the browser always produce the same string.
 */

export function formatInt(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "-" : "";
  return sign + String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function formatUzs(value: number): string {
  return `${formatInt(value)} so'm`;
}

/** Short form for axis ticks: 1 200 000 → 1,2 mln. */
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${trim(value / 1_000_000_000)} mlrd`;
  if (abs >= 1_000_000) return `${trim(value / 1_000_000)} mln`;
  if (abs >= 10_000) return `${trim(value / 1_000)} ming`;
  return formatInt(value);
}

function trim(value: number): string {
  return (Math.round(value * 10) / 10).toString().replace(".", ",");
}

export function formatUsd(value: number): string {
  if (value === 0) return "$0";
  if (Math.abs(value) < 0.01) return "<$0.01";
  return `$${value.toFixed(2)}`;
}

/** Dollars for per-request amounts, which are usually far below a cent. */
export function formatUsdFine(value: number): string {
  if (value === 0) return "$0";
  if (Math.abs(value) >= 0.01) return formatUsd(value);
  return `$${Number(value.toPrecision(2))}`;
}

export function formatPercent(value: number): string {
  return `${trim(value)}%`;
}

const MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];

/** "2026-12-03" → "3-dek". */
export function formatDay(day: string): string {
  const [, month, date] = day.split("-");
  return `${Number(date)}-${MONTHS[Number(month) - 1] ?? month}`;
}

/** ISO instant → "3-dek, 14:05" in Tashkent time. */
export function formatDateTime(iso: string): string {
  const local = new Date(Date.parse(iso) + 5 * 60 * 60 * 1000).toISOString();
  return `${formatDay(local.slice(0, 10))}, ${local.slice(11, 16)}`;
}

export type Delta =
  | { kind: "none" }
  | { kind: "new" }
  | { kind: "change"; percent: number; direction: "up" | "down" | "flat" };

export function computeDelta(current: number, previous: number): Delta {
  if (previous === 0) return current === 0 ? { kind: "none" } : { kind: "new" };
  const percent = ((current - previous) / previous) * 100;
  const direction = Math.abs(percent) < 0.5 ? "flat" : percent > 0 ? "up" : "down";
  return { kind: "change", percent, direction };
}
