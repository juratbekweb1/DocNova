"use client";

import * as React from "react";
import { motion } from "motion/react";

export function HeroScrollIndicator() {
  return (
    <motion.div
      className="pointer-events-none absolute bottom-6 left-1/2 flex hidden -translate-x-1/2 flex-col items-center gap-2 sm:bottom-10 md:flex"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.5, duration: 1 }}
      aria-hidden="true"
    >
      <span className="text-foreground-secondary text-[10px] font-medium tracking-widest uppercase">
        Scroll to explore
      </span>
      <div className="bg-border relative h-12 w-[1px] overflow-hidden">
        <motion.div
          className="bg-primary absolute top-0 left-0 h-1/2 w-full"
          animate={{
            y: ["-100%", "200%"],
          }}
          transition={{
            repeat: Infinity,
            duration: 1.5,
            ease: "linear",
          }}
        />
      </div>
    </motion.div>
  );
}
