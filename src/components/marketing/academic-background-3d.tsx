import React from "react";

/**
 * AcademicBackground3D
 * ------------------------------------------------------------------
 * The quiet stage behind marketing and hub pages:
 *  - paper (light) / night ink (dark) base, taken from theme tokens;
 *  - a single nova light at the top centre, with a touch of gilt warmth;
 *  - no lines, no grid, no moving particles.
 * Static, so it costs nothing while scrolling. On mobile the container is
 * absolute (not fixed) to avoid address-bar resize repaints, and the softer
 * halo layers are desktop only.
 */
export function AcademicBackground3D() {
  return (
    <div
      aria-hidden="true"
      className="bg-background pointer-events-none absolute inset-0 z-0 overflow-hidden md:fixed"
    >
      {/* Nova light, top centre */}
      <div className="absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_60%_55%_at_50%_-12%,oklch(0.585_0.18_268/0.08),transparent_72%)] dark:bg-[radial-gradient(ellipse_60%_55%_at_50%_-12%,oklch(0.585_0.18_268/0.2),transparent_72%)]" />

      {/* Gilt warmth at the very top (desktop) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 hidden justify-center md:flex">
        <div className="h-[240px] w-[680px] bg-[radial-gradient(ellipse_at_top,oklch(0.81_0.125_77/0.12),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_top,oklch(0.81_0.125_77/0.08),transparent_70%)]" />
      </div>

      {/* Side ambience, very low contrast (desktop) */}
      <div className="absolute inset-0 hidden bg-[radial-gradient(circle_at_88%_18%,oklch(0.585_0.18_268/0.05),transparent_45%)] md:block dark:bg-[radial-gradient(circle_at_88%_18%,oklch(0.585_0.18_268/0.09),transparent_45%)]" />
    </div>
  );
}
