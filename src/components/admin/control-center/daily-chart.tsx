"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { CHART } from "./theme";
import { formatCompact, formatDay } from "./format";

export interface DailyChartProps {
  /** Names the series in the tooltip and the table, e.g. "Yangi foydalanuvchilar". */
  label: string;
  points: Array<{ day: string; value: number }>;
  /** Formats a value for the tooltip and the table. */
  format: "int" | "uzs" | "usd";
  color?: string;
}

const W = 640;
const H = 210;
const PAD = { top: 10, right: 8, bottom: 26, left: 52 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;

function formatValue(value: number, format: DailyChartProps["format"]): string {
  if (format === "usd") return value === 0 ? "$0" : `$${value.toFixed(value < 1 ? 4 : 2)}`;
  const grouped = String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return format === "uzs" ? `${grouped} so'm` : grouped;
}

/** Rounds the axis maximum up to 1, 2, 2.5 or 5 × 10ⁿ so ticks are clean numbers. */
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const base = 10 ** exponent;
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (value <= step * base) return step * base;
  }
  return 10 * base;
}

/** A column with a 4px rounded top anchored to the baseline. */
function columnPath(x: number, y: number, width: number, height: number): string {
  const r = Math.min(4, width / 2, height);
  const bottom = y + height;
  return `M${x},${bottom} V${y + r} Q${x},${y} ${x + r},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${bottom} Z`;
}

/**
 * One series per day as columns, with a hover / keyboard tooltip and a table view.
 * Single series, so no legend: the panel title names it.
 */
export function DailyChart({ label, points, format, color = CHART.series1 }: DailyChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tableId = useId();

  const { max, ticks } = useMemo(() => {
    const top = niceMax(Math.max(0, ...points.map((p) => p.value)));
    return { max: top, ticks: [0, top / 2, top] };
  }, [points]);

  const n = points.length;
  const slot = n > 0 ? PLOT_W / n : PLOT_W;
  const gap = n > 60 ? 1 : 2;
  const barWidth = Math.max(1, Math.min(28, slot - gap));
  const labelEvery = Math.max(1, Math.ceil(n / 7));

  const indexFromPointer = (event: PointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || n === 0) return null;
    const x = ((event.clientX - rect.left) / rect.width) * W - PAD.left;
    if (x < 0 || x > PLOT_W) return null;
    return Math.min(n - 1, Math.max(0, Math.floor(x / slot)));
  };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (n === 0) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 1 : -1;
      setActive((current) => Math.min(n - 1, Math.max(0, (current ?? n - 1) + step)));
    } else if (event.key === "Escape") {
      setActive(null);
    }
  };

  const activePoint = active !== null ? points[active] : null;
  const activeCenter = active !== null ? PAD.left + active * slot + slot / 2 : 0;

  return (
    <div className="relative">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
        role="img"
        aria-label={`${label}, kunlar bo'yicha. Qiymatlar uchun chap/o'ng tugmalari yoki jadvalni oching.`}
        aria-describedby={tableId}
        tabIndex={0}
        onPointerMove={(e) => setActive(indexFromPointer(e))}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((current) => current ?? (n > 0 ? n - 1 : null))}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
      >
        {ticks.map((tick) => {
          const y = PAD.top + PLOT_H - (tick / max) * PLOT_H;
          return (
            <g key={tick}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} stroke={CHART.grid} />
              <text
                x={PAD.left - 8}
                y={y}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={11}
                fill={CHART.axisText}
              >
                {format === "usd"
                  ? `$${tick < 1 ? tick.toFixed(2) : formatCompact(tick)}`
                  : formatCompact(tick)}
              </text>
            </g>
          );
        })}

        {points.map((point, i) => {
          const height = (point.value / max) * PLOT_H;
          const x = PAD.left + i * slot + (slot - barWidth) / 2;
          const y = PAD.top + PLOT_H - height;
          return point.value > 0 ? (
            <path
              key={point.day}
              d={columnPath(x, y, barWidth, Math.max(height, 1))}
              fill={color}
              opacity={active === null || active === i ? 1 : 0.45}
            />
          ) : null;
        })}

        {activePoint && (
          <line
            x1={activeCenter}
            x2={activeCenter}
            y1={PAD.top}
            y2={PAD.top + PLOT_H}
            stroke="rgba(226,232,240,0.35)"
            strokeDasharray="3 3"
          />
        )}

        {points.map((point, i) =>
          i % labelEvery === 0 || i === n - 1 ? (
            <text
              key={`x-${point.day}`}
              x={PAD.left + i * slot + slot / 2}
              y={H - 8}
              textAnchor="middle"
              fontSize={11}
              fill={CHART.axisText}
            >
              {formatDay(point.day)}
            </text>
          ) : null
        )}
      </svg>

      {activePoint && (
        <div
          className="pointer-events-none absolute top-1 z-10 -translate-x-1/2 rounded-lg border border-white/10 bg-slate-950/95 px-3 py-2 text-xs shadow-lg"
          style={{ left: `${(activeCenter / W) * 100}%` }}
          role="status"
        >
          <p className="font-semibold text-slate-50 tabular-nums">
            {formatValue(activePoint.value, format)}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-slate-400">
            <span className="inline-block h-0.5 w-3 rounded" style={{ background: color }} />
            {formatDay(activePoint.day)}
          </p>
        </div>
      )}

      <details className="mt-2 text-xs text-slate-400">
        <summary className="cursor-pointer select-none hover:text-slate-200">
          Jadval ko&apos;rinishi
        </summary>
        <div className="mt-2 max-h-56 overflow-auto rounded-lg border border-white/10">
          <table id={tableId} className="w-full text-left">
            <caption className="sr-only">{label}</caption>
            <thead className="sticky top-0 bg-slate-900 text-slate-400">
              <tr>
                <th className="px-3 py-1.5 font-medium">Kun</th>
                <th className="px-3 py-1.5 text-right font-medium">{label}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {points.map((point) => (
                <tr key={point.day}>
                  <td className="px-3 py-1">{formatDay(point.day)}</td>
                  <td className="px-3 py-1 text-right tabular-nums">
                    {formatValue(point.value, format)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
