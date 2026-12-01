import React from "react";
import { NovaField } from "./nova-field";

/**
 * AcademicBackground3D
 * ------------------------------------------------------------------
 * Premium 3D stage behind marketing and hub pages:
 *  - paper (light) / night ink (dark) base from theme tokens;
 *  - a nova light at the top centre with gilt warmth;
 *  - two slowly drifting aurora fields in the brand hues (desktop);
 *  - NovaField: a real-perspective 3D star volume that turns slowly and
 *    answers the pointer with parallax (desktop, canvas).
 * On mobile the container is absolute (not fixed) to avoid address-bar resize
 * repaints, and the animated layers are desktop only; phones get the static
 * nova light and a still aurora.
 */
export function AcademicBackground3D() {
  return (
    <div
      aria-hidden="true"
      className="bg-background pointer-events-none absolute inset-0 z-0 overflow-hidden md:fixed"
    >
      {/* Aurora fields */}
      <div className="aurora-a absolute -top-[20%] -left-[15%] h-[75vh] w-[70vw] rounded-full bg-[radial-gradient(closest-side,oklch(0.585_0.18_268/0.14),transparent)] dark:bg-[radial-gradient(closest-side,oklch(0.5_0.2_268/0.32),transparent)]" />
      <div className="aurora-b absolute top-[10%] -right-[20%] hidden h-[70vh] w-[65vw] rounded-full bg-[radial-gradient(closest-side,oklch(0.62_0.13_310/0.1),transparent)] md:block dark:bg-[radial-gradient(closest-side,oklch(0.45_0.15_310/0.26),transparent)]" />
      <div className="aurora-a absolute -bottom-[25%] left-[20%] hidden h-[60vh] w-[60vw] rounded-full bg-[radial-gradient(closest-side,oklch(0.6_0.1_195/0.08),transparent)] [animation-delay:-11s] md:block dark:bg-[radial-gradient(closest-side,oklch(0.45_0.12_200/0.2),transparent)]" />

      {/* Nova light, top centre */}
      <div className="absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_60%_55%_at_50%_-12%,oklch(0.585_0.18_268/0.1),transparent_72%)] dark:bg-[radial-gradient(ellipse_60%_55%_at_50%_-12%,oklch(0.585_0.18_268/0.22),transparent_72%)]" />

      {/* Gilt warmth at the very top (desktop) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 hidden justify-center md:flex">
        <div className="h-[240px] w-[680px] bg-[radial-gradient(ellipse_at_top,oklch(0.81_0.125_77/0.14),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_top,oklch(0.81_0.125_77/0.1),transparent_70%)]" />
      </div>

      {/* 3D orbit system around the nova (desktop): tilted rings turning at
          different speeds, each carrying a lit body */}
      <div className="orbit-stage absolute top-[52%] left-[70%] hidden h-[96vmin] w-[96vmin] -translate-x-1/2 -translate-y-1/2 md:block">
        <div className="orbit-core" />
        <div className="orbit-plane" style={{ transform: "rotateX(72deg) rotateY(-12deg)" }}>
          <div className="orbit-ring" style={{ animationDuration: "48s" }}>
            <span className="orbit-body" />
          </div>
        </div>
        <div
          className="orbit-plane"
          style={{ transform: "rotateX(64deg) rotateY(28deg) scale(0.72)" }}
        >
          <div
            className="orbit-ring"
            style={{ animationDuration: "32s", animationDirection: "reverse" }}
          >
            <span className="orbit-body cool" />
          </div>
        </div>
        <div
          className="orbit-plane"
          style={{ transform: "rotateX(78deg) rotateY(-38deg) scale(1.28)" }}
        >
          <div className="orbit-ring opacity-70" style={{ animationDuration: "90s" }}>
            <span className="orbit-body" />
            <span className="orbit-body cool" style={{ top: "auto", bottom: "-7px" }} />
          </div>
        </div>
      </div>

      {/* 3D star volume (desktop) */}
      <NovaField className="absolute inset-0 hidden h-full w-full md:block" />

      {/* Soft vignette so content always reads */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_90%_at_50%_40%,transparent_55%,var(--background)_100%)]" />
    </div>
  );
}
