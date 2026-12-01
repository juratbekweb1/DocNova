import * as React from "react";
import { cn } from "@/lib/utils";

export function HeroBackground({ className }: { className?: string }) {
  return (
    <div
      className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}
      aria-hidden="true"
    >
      {/* Base Background */}
      <div className="bg-background absolute inset-0" />

      {/* Grid Pattern */}
      <div
        className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:32px_32px]"
        style={{
          WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, #000 60%, transparent 100%)",
          maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, #000 60%, transparent 100%)",
        }}
      />

      {/* Radial Gradients for Glow Effects */}
      <div className="bg-primary/20 absolute top-0 left-1/2 h-[600px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-[100px]" />
      <div className="bg-secondary/20 absolute top-[20%] left-[-10%] h-[400px] w-[400px] rounded-full opacity-40 blur-[120px]" />
      <div className="bg-accent/20 absolute top-[20%] right-[-10%] h-[500px] w-[500px] rounded-full opacity-40 blur-[120px]" />

      {/* CSS Noise Texture (Subtle) */}
      <div
        className="absolute inset-0 opacity-[0.04] mix-blend-screen"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")",
          backgroundRepeat: "repeat",
        }}
      />

      {/* Bottom Vignette */}
      <div className="from-background absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t to-transparent" />
    </div>
  );
}
