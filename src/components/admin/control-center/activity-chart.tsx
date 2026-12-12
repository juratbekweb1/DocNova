"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatCompact, formatDay } from "./format";
import styles from "./glass.module.css";

export interface ActivitySeries {
  key: string;
  /** Tab text and the table's value column, e.g. "AI so'rovlari". */
  label: string;
  /** Short unit for the tooltip, e.g. "ta so'rov". */
  unit?: string;
  format: "int" | "uzs" | "usd";
  points: Array<{ day: string; value: number }>;
}

const W = 760;
const H = 260;
const PAD = { top: 18, right: 12, bottom: 30, left: 48 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;

function formatValue(value: number, format: ActivitySeries["format"]): string {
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

/**
 * Smooth path through the points (monotone cubic), so the curve never overshoots below zero or
 * above a peak the data does not have.
 */
function smoothPath(xy: Array<[number, number]>): string {
  const n = xy.length;
  if (n === 0) return "";
  if (n === 1) return `M${xy[0][0]},${xy[0][1]}`;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(xy[i + 1][0] - xy[i][0]);
    slope.push((xy[i + 1][1] - xy[i][1]) / dx[i]);
  }
  const tangent: number[] = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    tangent.push(slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2);
  }
  tangent.push(slope[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }
    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      tangent[i] = t * a * slope[i];
      tangent[i + 1] = t * b * slope[i];
    }
  }
  let d = `M${xy[0][0].toFixed(1)},${xy[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const c1x = xy[i][0] + dx[i] / 3;
    const c1y = xy[i][1] + (tangent[i] * dx[i]) / 3;
    const c2x = xy[i + 1][0] - dx[i] / 3;
    const c2y = xy[i + 1][1] - (tangent[i + 1] * dx[i]) / 3;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${xy[i + 1][0].toFixed(1)},${xy[i + 1][1].toFixed(1)}`;
  }
  return d;
}

/**
 * The dashboard's main chart: one glowing line per chosen series, switched with tabs, with a
 * hover / keyboard tooltip and a table view so the numbers are readable without the picture.
 */
export function ActivityChart({ series }: { series: ActivitySeries[] }) {
  const [selected, setSelected] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tableId = useId();
  const gradientId = useId();
  const glowId = useId();

  const current = series[selected] ?? series[0];
  const points = useMemo(() => current?.points ?? [], [current]);
  const n = points.length;

  const { max, ticks, xy, peak } = useMemo(() => {
    const top = niceMax(Math.max(0, ...points.map((p) => p.value)));
    const step = n > 1 ? PLOT_W / (n - 1) : 0;
    const coords = points.map(
      (p, i) =>
        [
          PAD.left + (n > 1 ? i * step : PLOT_W / 2),
          PAD.top + PLOT_H - (p.value / top) * PLOT_H,
        ] as [number, number]
    );
    let best = -1;
    points.forEach((p, i) => {
      if (p.value > 0 && (best < 0 || p.value > points[best].value)) best = i;
    });
    return { max: top, ticks: [0, top / 2, top], xy: coords, peak: best };
  }, [points, n]);

  if (!current) return null;

  const line = smoothPath(xy);
  const area =
    n > 0 ? `${line} L${xy[n - 1][0]},${PAD.top + PLOT_H} L${xy[0][0]},${PAD.top + PLOT_H} Z` : "";
  const labelEvery = Math.max(1, Math.ceil(n / 7));
  const allZero = points.every((p) => p.value === 0);

  const indexFromPointer = (event: PointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || n === 0) return null;
    const x = ((event.clientX - rect.left) / rect.width) * W - PAD.left;
    if (x < -10 || x > PLOT_W + 10) return null;
    return n > 1 ? Math.min(n - 1, Math.max(0, Math.round(x / (PLOT_W / (n - 1))))) : 0;
  };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (n === 0) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 1 : -1;
      setActive((value) => Math.min(n - 1, Math.max(0, (value ?? n - 1) + step)));
    } else if (event.key === "Escape") {
      setActive(null);
    }
  };

  const shown = active ?? (peak >= 0 ? peak : null);
  const shownPoint = shown !== null ? points[shown] : null;
  const shownXY = shown !== null ? xy[shown] : null;

  return (
    <div>
      <div
        role="tablist"
        aria-label="Grafik turi"
        className={`${styles.tabs} mb-3 inline-flex max-w-full gap-1 overflow-x-auto rounded-full p-1`}
      >
        {series.map((s, i) => (
          <button
            key={s.key}
            type="button"
            role="tab"
            aria-selected={i === selected}
            onClick={() => {
              setSelected(i);
              setActive(null);
            }}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs transition-colors ${
              i === selected ? styles.tabOn : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full touch-none overflow-visible outline-none focus-visible:ring-2 focus-visible:ring-[#e9b85c]/60"
          role="img"
          aria-label={`${current.label}, kunlar bo'yicha. Qiymatlar uchun chap/o'ng tugmalari yoki jadvalni oching.`}
          aria-describedby={tableId}
          tabIndex={0}
          onPointerMove={(e) => setActive(indexFromPointer(e))}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={onKeyDown}
        >
          <defs>
            <linearGradient id={`${gradientId}-line`} x1="0" x2="1">
              <stop offset="0" stopColor="#7c6cff" />
              <stop offset="0.6" stopColor="#9fb4ff" />
              <stop offset="1" stopColor="#e9b85c" />
            </linearGradient>
            <linearGradient id={`${gradientId}-area`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7c6cff" stopOpacity="0.35" />
              <stop offset="1" stopColor="#7c6cff" stopOpacity="0" />
            </linearGradient>
            <filter id={glowId} x="-10%" y="-30%" width="120%" height="160%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {ticks.map((tick) => {
            const y = PAD.top + PLOT_H - (tick / max) * PLOT_H;
            return (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  x2={W - PAD.right}
                  y1={y}
                  y2={y}
                  stroke="rgba(255,255,255,0.07)"
                  strokeDasharray="3 6"
                />
                <text
                  x={PAD.left - 10}
                  y={y}
                  textAnchor="end"
                  dominantBaseline="middle"
                  fontSize={11}
                  fill="#5f6685"
                  className={styles.mono}
                >
                  {current.format === "usd"
                    ? `$${tick < 1 ? tick.toFixed(2) : formatCompact(tick)}`
                    : formatCompact(tick)}
                </text>
              </g>
            );
          })}

          {n > 0 && <path d={area} fill={`url(#${gradientId}-area)`} />}
          {n > 0 && (
            <path
              key={current.key}
              d={line}
              className={styles.draw}
              stroke={`url(#${gradientId}-line)`}
              strokeWidth={2.5}
              fill="none"
              filter={`url(#${glowId})`}
            />
          )}

          {shownXY && shownPoint && (
            <g>
              <line
                x1={shownXY[0]}
                x2={shownXY[0]}
                y1={shownXY[1]}
                y2={PAD.top + PLOT_H}
                stroke="rgba(255,255,255,0.18)"
                strokeDasharray="2 4"
              />
              <circle
                cx={shownXY[0]}
                cy={shownXY[1]}
                r={11}
                fill="none"
                stroke="#9fb4ff"
                strokeOpacity={0.5}
              />
              <circle cx={shownXY[0]} cy={shownXY[1]} r={5} fill="#fff" />
            </g>
          )}

          {points.map((point, i) =>
            i % labelEvery === 0 || i === n - 1 ? (
              <text
                key={`x-${point.day}`}
                x={xy[i][0]}
                y={H - 8}
                textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
                fontSize={10.5}
                fill="#5f6685"
                className={styles.mono}
              >
                {formatDay(point.day).toUpperCase()}
              </text>
            ) : null
          )}
        </svg>

        {shownXY && shownPoint && !allZero && (
          <div
            className={`pointer-events-none absolute z-10 rounded-xl border border-white/15 bg-[#141838]/90 px-3.5 py-2 text-xs shadow-lg backdrop-blur ${
              shownXY[0] > W * 0.7 ? "-translate-x-[calc(100%+14px)]" : "translate-x-[14px]"
            }`}
            style={{
              left: `${(shownXY[0] / W) * 100}%`,
              top: `${Math.max(0, (shownXY[1] / H) * 100 - 12)}%`,
            }}
            role="status"
          >
            <p className={`${styles.mono} text-[10.5px] tracking-wider text-slate-400`}>
              {formatDay(shownPoint.day).toUpperCase()}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-white tabular-nums">
              {formatValue(shownPoint.value, current.format)}
              {current.unit && current.format === "int" ? ` ${current.unit}` : ""}
            </p>
          </div>
        )}

        {allZero && (
          <p className="pointer-events-none absolute inset-x-0 top-[38%] text-center text-sm text-slate-400">
            Bu davrda {current.label.toLowerCase()} bo&apos;lmadi
          </p>
        )}
      </div>

      <details className="mt-2 text-xs text-slate-400">
        <summary className="cursor-pointer select-none hover:text-slate-200">
          Jadval ko&apos;rinishi
        </summary>
        <div className="mt-2 max-h-56 overflow-auto rounded-xl border border-white/10">
          <table id={tableId} className="w-full text-left">
            <caption className="sr-only">{current.label}</caption>
            <thead className="sticky top-0 bg-[#10132c] text-slate-400">
              <tr>
                <th className="px-3 py-1.5 font-medium">Kun</th>
                <th className="px-3 py-1.5 text-right font-medium">{current.label}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {points.map((point) => (
                <tr key={point.day}>
                  <td className="px-3 py-1">{formatDay(point.day)}</td>
                  <td className="px-3 py-1 text-right tabular-nums">
                    {formatValue(point.value, current.format)}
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
