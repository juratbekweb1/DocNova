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
const H = 270;
const PAD = { top: 22, right: 16, bottom: 30, left: 48 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;
/** Depth of the 3D columns: how far the side and top faces reach right and up. */
const DEPTH_X = 7;
const DEPTH_Y = 5;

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
 * The dashboard's main chart: one 3D glass column per day for the chosen series (tabs switch
 * series). The highest day is gold, the rest blue. Hover or arrow keys show a day's value, and a
 * table view keeps every number readable without the picture.
 */
export function ActivityChart({ series }: { series: ActivitySeries[] }) {
  const [selected, setSelected] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tableId = useId();
  const uid = useId().replace(/:/g, "");

  const current = series[selected] ?? series[0];
  const points = useMemo(() => current?.points ?? [], [current]);
  const n = points.length;

  const { max, ticks, peak } = useMemo(() => {
    let best = -1;
    points.forEach((p, i) => {
      if (p.value > 0 && (best < 0 || p.value > points[best].value)) best = i;
    });
    const top = niceMax(Math.max(0, ...points.map((p) => p.value)));
    return { max: top, ticks: [0, top / 2, top], peak: best };
  }, [points]);

  if (!current) return null;

  const slot = n > 0 ? PLOT_W / n : PLOT_W;
  const barWidth = Math.max(3, Math.min(22, slot * 0.62 - DEPTH_X / 2));
  const labelEvery = Math.max(1, Math.ceil(n / 7));
  const baseline = PAD.top + PLOT_H;
  const allZero = points.every((p) => p.value === 0);

  const barX = (i: number) => PAD.left + i * slot + (slot - barWidth - DEPTH_X) / 2;
  const barTop = (value: number) => baseline - Math.max(value > 0 ? 3 : 0, (value / max) * PLOT_H);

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
      setActive((value) => Math.min(n - 1, Math.max(0, (value ?? n - 1) + step)));
    } else if (event.key === "Escape") {
      setActive(null);
    }
  };

  const shown = active ?? (peak >= 0 ? peak : null);
  const shownPoint = shown !== null ? points[shown] : null;
  const shownCenter = shown !== null ? barX(shown) + (barWidth + DEPTH_X) / 2 : 0;
  const shownTop = shownPoint ? barTop(shownPoint.value) - DEPTH_Y : 0;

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
            {/* Blue glass: bright top edge fading to a deep, slightly see-through base. */}
            <linearGradient id={`${uid}-blue`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#9cc0ff" stopOpacity="0.95" />
              <stop offset="1" stopColor="#2457d6" stopOpacity="0.55" />
            </linearGradient>
            <linearGradient id={`${uid}-blueSide`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3b6fe0" stopOpacity="0.9" />
              <stop offset="1" stopColor="#13306f" stopOpacity="0.5" />
            </linearGradient>
            <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffe3a3" />
              <stop offset="1" stopColor="#b7791f" stopOpacity="0.7" />
            </linearGradient>
            <linearGradient id={`${uid}-goldSide`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#c58a2a" />
              <stop offset="1" stopColor="#6b4510" stopOpacity="0.6" />
            </linearGradient>
            <linearGradient id={`${uid}-fadeFill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask id={`${uid}-fade`} maskUnits="userSpaceOnUse">
              <rect x="0" y={baseline} width={W} height="18" fill={`url(#${uid}-fadeFill)`} />
            </mask>
            <filter id={`${uid}-glow`} x="-50%" y="-20%" width="200%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {ticks.map((tick) => {
            const y = baseline - (tick / max) * PLOT_H;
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

          {/* Glass floor the columns stand on. */}
          <polygon
            points={`${PAD.left},${baseline} ${W - PAD.right},${baseline} ${W - PAD.right + DEPTH_X},${baseline - DEPTH_Y} ${PAD.left + DEPTH_X},${baseline - DEPTH_Y}`}
            fill="rgba(79,140,255,0.08)"
            stroke="rgba(120,170,255,0.18)"
          />

          {/* Faint mirror image of the columns in the glass floor. */}
          <g mask={`url(#${uid}-fade)`} opacity={0.6} aria-hidden>
            {points.map((point, i) =>
              point.value > 0 ? (
                <rect
                  key={`r-${point.day}`}
                  x={barX(i)}
                  y={baseline}
                  width={barWidth}
                  height={Math.min(18, (baseline - barTop(point.value)) * 0.3)}
                  fill={`url(#${uid}-${i === peak ? "gold" : "blue"})`}
                />
              ) : null
            )}
          </g>

          <g key={current.key}>
            {points.map((point, i) => {
              if (point.value <= 0) return null;
              const x = barX(i);
              const y = barTop(point.value);
              const isPeak = i === peak;
              const dim = active !== null && active !== i;
              const front = `url(#${uid}-${isPeak ? "gold" : "blue"})`;
              const side = `url(#${uid}-${isPeak ? "goldSide" : "blueSide"})`;
              return (
                <g
                  key={point.day}
                  className={styles.bar}
                  style={{ animationDelay: `${0.25 + i * 0.025}s`, opacity: dim ? 0.4 : 1 }}
                  filter={isPeak ? `url(#${uid}-glow)` : undefined}
                >
                  <rect x={x} y={y} width={barWidth} height={baseline - y} fill={front} />
                  <polygon
                    points={`${x + barWidth},${y} ${x + barWidth + DEPTH_X},${y - DEPTH_Y} ${x + barWidth + DEPTH_X},${baseline - DEPTH_Y} ${x + barWidth},${baseline}`}
                    fill={side}
                  />
                  <polygon
                    points={`${x},${y} ${x + DEPTH_X},${y - DEPTH_Y} ${x + barWidth + DEPTH_X},${y - DEPTH_Y} ${x + barWidth},${y}`}
                    fill={isPeak ? "#fff1c6" : "#cfe0ff"}
                    opacity={0.9}
                  />
                  {/* Thin highlight down the front edge sells the glass. */}
                  <rect
                    x={x + 1.5}
                    y={y + 2}
                    width={1.2}
                    height={Math.max(0, baseline - y - 4)}
                    fill="#ffffff"
                    opacity={0.35}
                  />
                </g>
              );
            })}
          </g>

          {points.map((point, i) =>
            i % labelEvery === 0 || i === n - 1 ? (
              <text
                key={`x-${point.day}`}
                x={barX(i) + (barWidth + DEPTH_X) / 2}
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

        {shownPoint && !allZero && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-xl border border-white/15 bg-[#121733]/90 px-3.5 py-2 text-center text-xs whitespace-nowrap shadow-lg backdrop-blur"
            style={{
              left: `${Math.min(92, Math.max(8, (shownCenter / W) * 100))}%`,
              top: `calc(${(shownTop / H) * 100}% - 8px)`,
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

      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-400">
        <span className="flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-[3px] bg-[#4f8cff]" aria-hidden />
          Oddiy kun
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-[3px] bg-[#e9b85c]" aria-hidden />
          Eng faol kun
        </span>
        {n > 0 && (
          <span className={`${styles.mono} ml-auto text-[11px] tracking-wider text-[#5f6685]`}>
            O&apos;RTACHA:{" "}
            {formatValue(
              points.reduce((sum, p) => sum + p.value, 0) / n,
              current.format
            ).toUpperCase()}{" "}
            / KUN
          </span>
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
