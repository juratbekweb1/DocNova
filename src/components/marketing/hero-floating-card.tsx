"use client";

import * as React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

interface HeroFloatingCardProps {
  text: string;
  className?: string;
  delay?: number;
  yOffset?: number;
  duration?: number;
}

export function HeroFloatingCard({
  text,
  className,
  delay = 0,
  yOffset = 15,
  duration = 4,
}: HeroFloatingCardProps) {
  return (
    <motion.div
      className={cn(
        "border-border/50 bg-surface/90 absolute z-20 flex items-center gap-2 rounded-full border px-4 py-2 shadow-xl backdrop-blur-md",
        className
      )}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{
        opacity: 1,
        scale: 1,
        y: [0, -yOffset, 0],
      }}
      transition={{
        opacity: { delay, duration: 0.5 },
        scale: { delay, duration: 0.5, type: "spring", bounce: 0.4 },
        y: {
          delay: delay,
          duration,
          repeat: Infinity,
          ease: "easeInOut",
        },
      }}
    >
      <svg
        className="text-success h-4 w-4 shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={3}
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
      </svg>
      <span className="text-foreground text-sm font-semibold whitespace-nowrap">{text}</span>
    </motion.div>
  );
}
