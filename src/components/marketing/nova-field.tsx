"use client";

import * as React from "react";

type Star = { x: number; y: number; z: number; r: number; gilt: boolean; tw: number };

const STAR_COUNT = 520;
const DEPTH = 1600;

function makeStars(): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    // Points in a wide, shallow volume so the field reads as deep space, not a ball
    stars.push({
      x: (Math.random() - 0.5) * 2600,
      y: (Math.random() - 0.5) * 1800,
      z: (Math.random() - 0.5) * DEPTH,
      r: Math.random() * 1.1 + 0.35,
      gilt: Math.random() < 0.09,
      tw: Math.random() * Math.PI * 2,
    });
  }
  return stars;
}

/**
 * NovaField: a slowly turning 3D star volume rendered on a single canvas.
 * Perspective projection gives real depth (near stars are larger, brighter and
 * move faster); the pointer adds gentle parallax. Pauses when the tab is hidden,
 * draws a single still frame for reduced-motion users, and caps DPR at 1.5.
 */
export function NovaField({ className }: { className?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stars = makeStars();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let angle = 0;
    let running = true;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const isDark = () => document.documentElement.classList.contains("dark");

    const draw = (t: number) => {
      const dark = isDark();
      ctx.clearRect(0, 0, width, height);

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const tilt = 0.32 + pointer.y * 0.08;
      const cosX = Math.cos(tilt);
      const sinX = Math.sin(tilt);
      const focal = Math.max(width, 900) * 0.75;
      const cx = width / 2 + pointer.x * 30;
      const cy = height * 0.42 + pointer.y * 20;

      for (const s of stars) {
        // rotate around Y, then tilt around X
        const x1 = s.x * cos - s.z * sin;
        const z1 = s.x * sin + s.z * cos;
        const y2 = s.y * cosX - z1 * sinX;
        const z2 = s.y * sinX + z1 * cosX + DEPTH * 0.75;
        if (z2 <= 40) continue;

        const k = focal / z2;
        const px = cx + x1 * k;
        const py = cy + y2 * k;
        if (px < -20 || px > width + 20 || py < -20 || py > height + 20) continue;

        const near = Math.min(1, Math.max(0, 1.6 - z2 / DEPTH));
        const twinkle = reduce ? 1 : 0.75 + 0.25 * Math.sin(t * 0.0016 + s.tw);
        const radius = Math.max(0.3, s.r * k * 0.9);
        const alpha = (dark ? 0.85 : 0.45) * near * twinkle;

        if (s.gilt) {
          const glow = radius * 7;
          const g = ctx.createRadialGradient(px, py, 0, px, py, glow);
          g.addColorStop(
            0,
            dark ? `rgba(255,214,140,${alpha})` : `rgba(196,140,48,${alpha * 0.8})`
          );
          g.addColorStop(1, "rgba(255,214,140,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, glow, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = s.gilt
          ? dark
            ? `rgba(255,230,180,${alpha})`
            : `rgba(176,122,36,${alpha})`
          : dark
            ? `rgba(206,214,255,${alpha})`
            : `rgba(64,74,170,${alpha * 0.75})`;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (t: number) => {
      if (!running) return;
      angle += 0.00045;
      draw(t);
      raf = requestAnimationFrame(loop);
    };

    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!reduce && !running) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    if (reduce) {
      draw(0);
    } else {
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      raf = requestAnimationFrame(loop);
    }

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
