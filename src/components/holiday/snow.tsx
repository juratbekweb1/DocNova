"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import styles from "./holiday.module.css";
import { useHoliday } from "./use-holiday";

/** Pages people look at, not work in. Where there is text to read, the snow falls behind it. */
const PAGES: Record<string, "front" | "behind"> = {
  "/": "front",
  "/pricing": "front",
  "/login": "front",
  "/register": "front",
  "/checkout": "behind",
  "/ai-chat": "behind",
};

type Flake = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  alpha: number;
  phase: number;
  crystal: boolean;
};

export function Snow() {
  const holiday = useHoliday();
  const place = PAGES[usePathname()];
  if (!holiday || !place) return null;
  return <SnowCanvas className={place === "front" ? "z-[5]" : "-z-10"} />;
}

/** Shown on the dark theme only: white snow cannot be seen on the light one. */
function SnowCanvas({ className }: { className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const widthChanged = width !== window.innerWidth;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      // A phone changes the height each time its address bar hides: keep the same flakes then.
      if (!widthChanged) return;
      flakes = Array.from({ length: Math.min(64, Math.round(width / 20)) }, (_, i) => {
        const depth = Math.random();
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: 0.7 + depth * 1.6,
          speed: 9 + depth * 20,
          alpha: 0.18 + depth * 0.45,
          phase: Math.random() * 7,
          crystal: i % 9 === 0,
        };
      });
    };

    let request = 0;
    let last = 0;
    const frame = (time: number) => {
      // After a pause (hidden tab) the flakes go on from where they were.
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.y += flake.speed * dt;
        flake.x += Math.sin(time / 2600 + flake.phase) * 7 * dt;
        if (flake.y > height + 8) {
          flake.y = -8;
          flake.x = Math.random() * width;
        }
        ctx.globalAlpha = flake.alpha;
        ctx.beginPath();
        if (flake.crystal) {
          const arm = 3 + flake.radius * 1.5;
          for (let k = 0; k < 3; k++) {
            const angle = time / 6000 + flake.phase + (k * Math.PI) / 3;
            const dx = Math.cos(angle) * arm;
            const dy = Math.sin(angle) * arm;
            ctx.moveTo(flake.x - dx, flake.y - dy);
            ctx.lineTo(flake.x + dx, flake.y + dy);
          }
          ctx.strokeStyle = "#dfe7ff";
          ctx.stroke();
        } else {
          ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fillStyle = "#eef2ff";
          ctx.fill();
        }
      }
      request = requestAnimationFrame(frame);
    };

    resize();
    window.addEventListener("resize", resize);
    request = requestAnimationFrame(frame);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(request);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={cn(styles.snow, "hidden dark:block", className)}
    />
  );
}
