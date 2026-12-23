import { cn } from "@/lib/utils";
import styles from "./holiday.module.css";

type Point = readonly [number, number];

const OUTLINE: Point[] = [
  [160, 44],
  [121, 121],
  [141, 116],
  [93, 190],
  [124, 183],
  [61, 268],
  [143, 257],
  [141, 302],
  [180, 301],
  [178, 258],
  [261, 266],
  [196, 184],
  [229, 189],
  [180, 115],
  [200, 120],
];
const INNER: Point[][] = [
  [OUTLINE[2], OUTLINE[13]],
  [OUTLINE[4], [160, 150], OUTLINE[11]],
  [OUTLINE[6], [160, 215], OUTLINE[9]],
  [OUTLINE[0], [160, 150], [160, 215]],
  [OUTLINE[3], [160, 215], OUTLINE[12]],
];
const POINTS: Point[] = [
  ...OUTLINE.slice(1),
  [160, 150],
  [160, 215],
  [118, 228],
  [205, 226],
  [152, 186],
];
const COLORS = ["#dfe6ff", "#8ea6ff", "#f0b65a", "#dfe6ff", "#d58fb0"];
const SIZES = [2.6, 3.6, 2.2, 3];

const path = (points: readonly Point[]) => `M${points.map((p) => p.join(" ")).join("L")}`;

/** A New Year fir made of joined stars. It draws itself once when it appears. */
export function StarFir({ className }: { className?: string }) {
  return (
    <svg viewBox="40 6 242 304" className={cn(styles.fir, className)} aria-hidden="true">
      <path className={styles.line} pathLength={1} d={`${path(OUTLINE)}Z`} />
      {INNER.map((points, i) => (
        <path key={i} className={cn(styles.line, styles.inner)} pathLength={1} d={path(points)} />
      ))}
      {POINTS.map(([x, y], i) => (
        <g
          key={i}
          className={styles.point}
          style={{ animationDelay: `${0.35 + i * 0.12}s, ${3 + i * 0.37}s` }}
          fill={COLORS[i % COLORS.length]}
          transform={`translate(${x} ${y})`}
        >
          <circle r={SIZES[i % SIZES.length] * 2.6} opacity="0.16" />
          <circle r={SIZES[i % SIZES.length]} />
        </g>
      ))}
      <g className={styles.top} fill="#ffcf75">
        <circle cx="160" cy="41" r="36" opacity="0.07" />
        <circle cx="160" cy="41" r="24" opacity="0.12" />
        <path d="M160 10Q164 34 190 40 164 46 160 72 156 46 130 40 156 34 160 10" />
      </g>
    </svg>
  );
}
