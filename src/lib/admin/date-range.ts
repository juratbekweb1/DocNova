/**
 * Date ranges for admin reports, in Tashkent days (UTC+5, no daylight saving).
 * Parsed from search params, so every chart and figure on a page reads the same slice.
 */

export const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_RANGE_DAYS = 366;

export const RANGE_PRESETS = ["today", "7d", "30d", "90d"] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];

export interface DateRange {
  /** "custom" when from/to came from the URL. */
  preset: RangePreset | "custom";
  /** Inclusive start, a UTC instant at Tashkent midnight. */
  start: Date;
  /** Exclusive end, a UTC instant at Tashkent midnight. */
  end: Date;
  /** The same number of days immediately before `start`, for period-over-period deltas. */
  previousStart: Date;
  /** Tashkent calendar days in the range, oldest first, as YYYY-MM-DD. */
  days: string[];
  /** First and last day, as YYYY-MM-DD, for the URL and the label. */
  from: string;
  to: string;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Tashkent calendar day of an instant, as YYYY-MM-DD. */
export function tashkentDay(instant: Date): string {
  return new Date(instant.getTime() + TASHKENT_OFFSET_MS).toISOString().slice(0, 10);
}

/** UTC instant of Tashkent midnight at the start of a YYYY-MM-DD day. */
function startOfTashkentDay(day: string): Date {
  return new Date(Date.parse(`${day}T00:00:00Z`) - TASHKENT_OFFSET_MS);
}

function parseDay(value: unknown): string | null {
  if (typeof value !== "string" || !ISO_DAY.test(value)) return null;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed)) return null;
  // Reject rollovers such as 2026-02-31.
  return new Date(parsed).toISOString().slice(0, 10) === value ? value : null;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function build(preset: DateRange["preset"], from: string, to: string): DateRange {
  const start = startOfTashkentDay(from);
  const end = new Date(startOfTashkentDay(to).getTime() + DAY_MS);
  const dayCount = Math.round((end.getTime() - start.getTime()) / DAY_MS);
  const days = Array.from({ length: dayCount }, (_, i) =>
    tashkentDay(new Date(start.getTime() + i * DAY_MS))
  );
  return {
    preset,
    start,
    end,
    previousStart: new Date(start.getTime() - dayCount * DAY_MS),
    days,
    from,
    to,
  };
}

const PRESET_DAYS: Record<RangePreset, number> = { today: 1, "7d": 7, "30d": 30, "90d": 90 };

export function parseDateRange(
  params: Record<string, string | string[] | undefined>,
  now: Date = new Date()
): DateRange {
  const today = tashkentDay(now);

  const from = parseDay(first(params.from));
  const to = parseDay(first(params.to));
  if (from && to && from <= to && to <= today) {
    const span = (Date.parse(to) - Date.parse(from)) / DAY_MS + 1;
    if (span <= MAX_RANGE_DAYS) return build("custom", from, to);
  }

  const requested = first(params.range);
  const preset = (RANGE_PRESETS as readonly string[]).includes(requested ?? "")
    ? (requested as RangePreset)
    : "30d";
  const startDay = tashkentDay(
    new Date(Date.parse(`${today}T00:00:00Z`) - (PRESET_DAYS[preset] - 1) * DAY_MS)
  );
  return build(preset, startDay, today);
}
