"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type TiltCardProps = {
  /** OKLCH hue (0-360) that colours this card's glow, border and icon. */
  hue: number;
  className?: string;
  children: React.ReactNode;
  /** Maximum tilt in degrees. */
  max?: number;
};

/**
 * TiltCard: a surface that leans toward the pointer in 3D, with a light that
 * follows the cursor and a slowly orbiting coloured edge on hover.
 * Touch devices and reduced-motion users get a static card.
 */
export function TiltCard({ hue, className, children, max = 7 }: TiltCardProps) {
  const ref = React.useRef<HTMLDivElement>(null);

  const lean = (x: number, y: number) => {
    ref.current?.style.setProperty(
      "transform",
      `perspective(1000px) rotateX(${(max - 2 * max * y).toFixed(2)}deg) rotateY(${(2 * max * x - max).toFixed(2)}deg)`
    );
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || !ref.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    lean(x, y);
    ref.current.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    ref.current.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={() => lean(0.5, 0.5)}
      style={
        {
          transition:
            "transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow var(--duration-slow) var(--ease-out-quart)",
          transformStyle: "preserve-3d",
          "--card-h": hue,
        } as React.CSSProperties
      }
      className={cn("nova-card group/card relative h-full rounded-2xl", className)}
    >
      {children}
    </div>
  );
}

/** Icon tile coloured from the parent card's hue, lifted off the surface in 3D. */
export function TiltIcon({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "nova-card-icon relative flex h-12 w-12 items-center justify-center rounded-2xl text-white",
        className
      )}
    >
      {children}
    </div>
  );
}
