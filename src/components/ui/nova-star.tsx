import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * NovaStar: the brand glyph. A four-pointed star with concave sides,
 * drawn as a single path so it stays crisp at any size.
 */
export function NovaStar({
  className,
  strokeOnly = false,
  ...props
}: React.SVGProps<SVGSVGElement> & { strokeOnly?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("h-4 w-4", className)}
      fill={strokeOnly ? "none" : "currentColor"}
      stroke={strokeOnly ? "currentColor" : "none"}
      strokeWidth={strokeOnly ? 1.25 : 0}
      {...props}
    >
      <path d="M12 0.75C12.6 7.4 16.6 11.4 23.25 12C16.6 12.6 12.6 16.6 12 23.25C11.4 16.6 7.4 12.6 0.75 12C7.4 11.4 11.4 7.4 12 0.75Z" />
    </svg>
  );
}

/**
 * NovaBurst: the star with fine radiating hairlines, used as a hero ornament.
 * Purely decorative.
 */
export function NovaBurst({ className, rays = 48 }: { className?: string; rays?: number }) {
  const lines = Array.from({ length: rays }, (_, i) => {
    const angle = (i / rays) * Math.PI * 2;
    const long = i % 4 === 0;
    const inner = long ? 34 : 46;
    const outer = long ? 196 : i % 2 === 0 ? 132 : 98;
    return {
      x1: 200 + Math.cos(angle) * inner,
      y1: 200 + Math.sin(angle) * inner,
      x2: 200 + Math.cos(angle) * outer,
      y2: 200 + Math.sin(angle) * outer,
      long,
    };
  });

  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" className={className} fill="none">
      <defs>
        <radialGradient id="nova-burst-fade" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.9" />
          <stop offset="70%" stopColor="currentColor" stopOpacity="0.18" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g stroke="url(#nova-burst-fade)" strokeLinecap="round">
        {lines.map((l, i) => (
          <line
            key={i}
            x1={l.x1.toFixed(2)}
            y1={l.y1.toFixed(2)}
            x2={l.x2.toFixed(2)}
            y2={l.y2.toFixed(2)}
            strokeWidth={l.long ? 0.9 : 0.5}
          />
        ))}
      </g>
      <circle
        cx="200"
        cy="200"
        r="58"
        stroke="currentColor"
        strokeOpacity="0.14"
        strokeWidth="0.6"
      />
      <circle
        cx="200"
        cy="200"
        r="118"
        stroke="currentColor"
        strokeOpacity="0.08"
        strokeWidth="0.6"
        strokeDasharray="1 5"
      />
    </svg>
  );
}
