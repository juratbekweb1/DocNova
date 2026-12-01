"use client";

import * as React from "react";
import { motion } from "motion/react";

import { LogoMark } from "@/components/layout/logo";

type AuthHeaderProps = {
  title: string;
  subtitle?: string;
};

export function AuthHeader({ title, subtitle }: AuthHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="mb-8 text-center"
    >
      <div className="bg-ink text-ink-foreground dark:bg-foreground dark:text-background mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-[0.9rem] shadow-md">
        <LogoMark className="h-8 w-8" />
      </div>
      <h1 className="font-display text-foreground text-[2.25rem] leading-tight tracking-[-0.015em]">
        {title}
      </h1>
      {subtitle ? (
        <p className="text-foreground-secondary mt-2.5 text-sm leading-relaxed">{subtitle}</p>
      ) : null}
    </motion.div>
  );
}
