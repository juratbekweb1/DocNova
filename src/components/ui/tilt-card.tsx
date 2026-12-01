"use client";

import * as React from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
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
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 180, damping: 18, mass: 0.6 };
  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), spring);
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), spring);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType === "touch" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    px.set(x);
    py.set(y);
    ref.current.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    ref.current.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  };

  const onLeave = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={
        {
          rotateX: reduce ? 0 : rotateX,
          rotateY: reduce ? 0 : rotateY,
          transformPerspective: 1000,
          transformStyle: "preserve-3d",
          "--card-h": hue,
        } as React.CSSProperties & Record<string, unknown>
      }
      className={cn("nova-card group/card relative h-full rounded-2xl", className)}
    >
      {children}
    </motion.div>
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
