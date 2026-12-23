"use client";

import { usePathname } from "next/navigation";
import styles from "./holiday.module.css";
import { useHoliday } from "./use-holiday";

const COLORS = ["#f0b65a", "#ffe9c4", "#8ea6ff", "#ffe9c4", "#d58fb0"];
const SWAGS = 12;
const WIDTH = 230;
const BULBS = [0.2, 0.4, 0.6, 0.8];

/** Pages where people write and edit stay free of decorations. */
const WORK_PAGES = [
  "/cv-builder",
  "/documents",
  "/academic/essay-builder",
  "/academic/presentation",
];

export function Garland() {
  const holiday = useHoliday();
  const pathname = usePathname();
  if (!holiday || WORK_PAGES.some((page) => pathname.startsWith(page))) return null;

  return (
    <div className={styles.garland} aria-hidden="true">
      {Array.from({ length: SWAGS }, (_, swag) => {
        const sag = swag % 2 ? 44 : 34;
        return (
          <svg key={swag} width={WIDTH} height={44}>
            <path className={styles.wire} d={`M0 0Q${WIDTH / 2} ${sag} ${WIDTH} 0`} />
            {BULBS.map((t, k) => {
              const i = swag * BULBS.length + k;
              const color = COLORS[i % COLORS.length];
              return (
                <g
                  key={t}
                  className={styles.bulb}
                  style={{ animationDelay: `${-0.43 * i}s` }}
                  fill={color}
                  transform={`translate(${WIDTH * t} ${2 * t * (1 - t) * sag + 3})`}
                >
                  <circle r="9" opacity="0.1" />
                  <circle r="5" opacity="0.22" />
                  <circle r="2.3" />
                </g>
              );
            })}
          </svg>
        );
      })}
    </div>
  );
}
