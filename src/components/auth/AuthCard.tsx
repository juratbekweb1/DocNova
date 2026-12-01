"use client";

import * as React from "react";
import { motion } from "motion/react";

type AuthCardProps = {
  children: React.ReactNode;
};

export function AuthCard({ children }: AuthCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="bg-surface ring-hairline mx-auto w-full max-w-md rounded-[1.75rem] p-8 shadow-xl ring-1 sm:p-10"
    >
      {children}
    </motion.div>
  );
}
