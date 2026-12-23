import * as React from "react";
import styles from "./pricing.module.css";

export type PlanSlug = "free" | "pro" | "premium";

/** Words printed on the drawn papers, from landing-i18n. */
export type PlanArtLabels = {
  essay: string;
  coursework: string;
  test: string;
  /** Two short lines on the thesis cover. */
  thesis: string[];
};

const LINE_WIDTHS = [1, 0.94, 1, 0.88, 0.97, 0.62];
const STAR = "M0-12Q1.6-1.6 12 0 1.6 1.6 0 12-1.6 1.6-12 0-1.6-1.6 0-12";
const INK = "#2a2416";

function Paper({ title, paint }: { title: string; paint: string }) {
  return (
    <>
      <rect x="-52" y="-70" width="104" height="146" rx="4" fill={`url(#${paint})`} />
      <text y="-44" textAnchor="middle" fontSize="11" fontWeight="700" fill={INK}>
        {title}
      </text>
      <rect x="-14" y="-37" width="28" height="2" fill="#b97a1c" />
      {Array.from({ length: 11 }, (_, i) => (
        <rect
          key={i}
          x="-38"
          y={-24 + i * 8.5}
          width={76 * LINE_WIDTHS[i % LINE_WIDTHS.length]}
          height="2.6"
          rx="1.3"
          fill={INK}
          opacity="0.28"
        />
      ))}
    </>
  );
}

function Slide() {
  return (
    <>
      <rect x="-68" y="-42" width="136" height="84" rx="6" fill="#1c2c63" stroke="#4a62b4" />
      <rect x="-54" y="-28" width="52" height="6" rx="3" fill="#f3f1ec" />
      <rect x="-54" y="-15" width="40" height="3" rx="1.5" fill="#9db1f5" />
      <rect x="-54" y="-8" width="44" height="3" rx="1.5" fill="#9db1f5" />
      <rect x="8" y="6" width="9" height="22" rx="2" fill="#6a8bf6" />
      <rect x="22" y="-6" width="9" height="34" rx="2" fill="#9db1f5" />
      <rect x="36" y="-20" width="9" height="48" rx="2" fill="#f0b65a" />
    </>
  );
}

function Test({ title, paint }: { title: string; paint: string }) {
  return (
    <>
      <rect x="-46" y="-62" width="92" height="128" rx="4" fill={`url(#${paint})`} />
      <text x="-33" y="-42" fontSize="10" fontWeight="700" fill={INK}>
        {title}
      </text>
      {[46, 38, 48, 34, 44].map((width, i) => (
        <React.Fragment key={i}>
          <circle
            cx="-28"
            cy={-24 + i * 17}
            r="4.6"
            fill={i % 2 ? "none" : "#3f7d5a"}
            stroke="#3f7d5a"
            strokeWidth="1.6"
          />
          <rect
            x="-16"
            y={-25 + i * 17}
            width={width}
            height="2.6"
            rx="1.3"
            fill={INK}
            opacity="0.35"
          />
        </React.Fragment>
      ))}
    </>
  );
}

function Thesis({ title, paint }: { title: string[]; paint: string }) {
  return (
    <>
      <rect x="-52" y="-74" width="116" height="156" rx="5" fill="#d9cfbb" />
      <rect x="-58" y="-78" width="116" height="160" rx="5" fill={`url(#${paint}-cover)`} />
      <rect x="-58" y="-78" width="13" height="160" rx="4" fill="#1a0f33" />
      <rect x="-36" y="-66" width="84" height="136" rx="3" fill="none" stroke="#b98d50" />
      {title.map((line, i) => (
        <text
          key={line}
          x="6"
          y={-30 + i * 17}
          textAnchor="middle"
          fontSize="14"
          fontWeight="700"
          fill="#ffd48a"
        >
          {line}
        </text>
      ))}
      <path transform="translate(6 24) scale(1.15)" d={STAR} fill="#f0b65a" />
    </>
  );
}

type Sheet = { x: number; y: number; tilt: number; draw: (paint: string) => React.ReactNode };

/**
 * The papers a plan is for, as a small fan: one essay on Free, a course paper with
 * slides and a test on Pro, a bound thesis on top of everything on Premium.
 * Each sheet is its own layer, so moving it never repaints its shadow.
 */
export function PlanArt({ plan, labels }: { plan: PlanSlug; labels: PlanArtLabels }) {
  const id = React.useId();
  const sheets: Record<PlanSlug, Sheet[]> = {
    free: [
      { x: 180, y: 114, tilt: -5, draw: (paint) => <Paper title={labels.essay} paint={paint} /> },
    ],
    pro: [
      { x: 268, y: 128, tilt: 13, draw: (paint) => <Test title={labels.test} paint={paint} /> },
      { x: 94, y: 122, tilt: -11, draw: () => <Slide /> },
      {
        x: 180,
        y: 114,
        tilt: 1,
        draw: (paint) => <Paper title={labels.coursework} paint={paint} />,
      },
    ],
    premium: [
      {
        x: 84,
        y: 130,
        tilt: -15,
        draw: (paint) => <Paper title={labels.coursework} paint={paint} />,
      },
      { x: 280, y: 118, tilt: 10, draw: () => <Slide /> },
      { x: 262, y: 140, tilt: 16, draw: (paint) => <Test title={labels.test} paint={paint} /> },
      {
        x: 178,
        y: 112,
        tilt: -2,
        draw: (paint) => <Thesis title={labels.thesis} paint={paint} />,
      },
    ],
  };

  return (
    <div className={styles.stage} aria-hidden="true">
      {sheets[plan].map((sheet, i) => {
        const paint = `${id}-${i}`;
        return (
          <svg
            key={i}
            viewBox="0 0 360 222"
            className={styles.sheet}
            style={
              {
                // How far the sheet sits from the middle of the fan, in card widths and degrees.
                "--dx": `${((180 - sheet.x) / 360) * 100}%`,
                "--turn": `${-sheet.tilt}deg`,
                "--out": sheet.x < 175 ? -1 : sheet.x > 185 ? 1 : 0,
                transformOrigin: `${(sheet.x / 360) * 100}% ${(sheet.y / 222) * 100}%`,
              } as React.CSSProperties
            }
          >
            <defs>
              <linearGradient id={paint} x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#fbf5e8" />
                <stop offset="1" stopColor="#d8cdb6" />
              </linearGradient>
              <linearGradient id={`${paint}-cover`} x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#5b3fa8" />
                <stop offset="1" stopColor="#2c1c58" />
              </linearGradient>
              <filter id={`${paint}-shadow`} x="-40%" y="-40%" width="180%" height="180%">
                <feDropShadow dy="8" stdDeviation="8" floodColor="#05060c" floodOpacity="0.42" />
              </filter>
            </defs>
            <g
              transform={`translate(${sheet.x} ${sheet.y}) rotate(${sheet.tilt})`}
              filter={`url(#${paint}-shadow)`}
            >
              {sheet.draw(paint)}
            </g>
          </svg>
        );
      })}
      {plan !== "free" && (
        <svg viewBox="0 0 360 222" className={styles.sparks}>
          <path transform="translate(302 34) scale(0.8)" d={STAR} />
          <path transform="translate(46 48) scale(0.5)" d={STAR} />
          <path transform="translate(236 22) scale(0.4)" d={STAR} />
        </svg>
      )}
    </div>
  );
}
