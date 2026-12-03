import { CHART, PLAN_COLORS } from "./theme";
import { formatInt, formatPercent } from "./format";

export interface BarListItem {
  key: string;
  label: string;
  value: number;
  /** Text shown at the bar's tip; the bar itself carries no color meaning beyond magnitude. */
  display: string;
  detail?: string;
}

/** Horizontal bars for a ranked breakdown, one hue, value as text beside every bar. */
export function BarList({ items, max }: { items: BarListItem[]; max?: number }) {
  const top = max ?? Math.max(0, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const width = top > 0 ? Math.max(2, (item.value / top) * 100) : 0;
        return (
          <li
            key={item.key}
            title={item.detail ? `${item.label}: ${item.display} · ${item.detail}` : undefined}
          >
            <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
              <span className="truncate text-slate-300">{item.label}</span>
              <span className="shrink-0 font-medium text-slate-100 tabular-nums">
                {item.display}
                {item.detail && (
                  <span className="ml-1.5 font-normal text-slate-500">{item.detail}</span>
                )}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/5">
              <div
                className="h-2 rounded-full"
                style={{ width: `${width}%`, background: CHART.series1 }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Users by plan as one segmented bar. Three fixed colors (validated set), a 2px gap between
 * segments, and a legend with counts so identity never rests on color alone.
 */
export function PlanSplit({ rows }: { rows: Array<{ plan: string; count: number }> }) {
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  return (
    <div>
      <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full bg-white/5">
        {total > 0 &&
          rows
            .filter((r) => r.count > 0)
            .map((r) => (
              <div
                key={r.plan}
                className="h-full first:rounded-l-full last:rounded-r-full"
                style={{ width: `${(r.count / total) * 100}%`, background: PLAN_COLORS[r.plan] }}
                title={`${r.plan}: ${formatInt(r.count)}`}
              />
            ))}
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-2 text-xs">
        {rows.map((r) => (
          <li key={r.plan} className="flex items-start gap-2">
            <span
              className="mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
              style={{ background: PLAN_COLORS[r.plan] }}
              aria-hidden
            />
            <span>
              <span className="block text-slate-300">{r.plan}</span>
              <span className="block font-medium text-slate-100 tabular-nums">
                {formatInt(r.count)}
                <span className="ml-1 font-normal text-slate-500">
                  {total > 0 ? formatPercent((r.count / total) * 100) : "0%"}
                </span>
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
