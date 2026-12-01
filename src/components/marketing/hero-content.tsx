"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import Link from "next/link";

export function HeroContent() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: "spring" as const, stiffness: 300, damping: 24 },
    },
  };

  return (
    <motion.div
      className="flex max-w-2xl flex-col items-start gap-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={itemVariants}>
        <Badge
          variant="outline"
          className="border-cyan-400/30 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 px-4 py-1.5 text-sm text-cyan-300 backdrop-blur-sm"
        >
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          AI Document Platform
        </Badge>
      </motion.div>

      <motion.h1
        variants={itemVariants}
        className="text-foreground text-4xl leading-[1.15] font-bold tracking-tight sm:text-5xl lg:text-6xl"
      >
        Build Your Dream Career with{" "}
        <span className="animate-gradient bg-gradient-to-r from-cyan-400 via-blue-500 to-cyan-400 bg-[length:200%_auto] bg-clip-text text-transparent">
          AI-Powered
        </span>{" "}
        Resumes
      </motion.h1>

      <motion.p
        variants={itemVariants}
        className="text-foreground-secondary max-w-xl text-lg leading-relaxed"
      >
        Transform your career story into a stunning, ATS-optimized resume. DocNova leverages
        advanced AI to create recruiter-winning resumes in minutes, not hours.
      </motion.p>

      <motion.div variants={itemVariants} className="mt-2 flex flex-wrap items-center gap-4">
        <Link href="/register" tabIndex={-1}>
          <Button
            size="lg"
            className="premium-button h-14 bg-gradient-to-r from-cyan-500 to-blue-600 px-8 text-base font-semibold shadow-lg shadow-cyan-500/50 transition-all hover:scale-105 hover:from-cyan-400 hover:to-blue-500 hover:shadow-cyan-500/70"
          >
            <Sparkles className="mr-2 h-5 w-5" />
            Start Building Free
          </Button>
        </Link>
        <Link href="/#templates" tabIndex={-1}>
          <Button
            variant="outline"
            size="lg"
            className="h-14 border-cyan-400/30 px-8 text-base font-semibold transition-all hover:scale-105 hover:border-cyan-400/50 hover:bg-cyan-500/10"
          >
            View Templates
          </Button>
        </Link>
      </motion.div>

      <motion.div
        variants={itemVariants}
        className="text-foreground-secondary mt-4 flex flex-wrap items-center gap-6 text-sm font-medium"
      >
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
          <svg
            className="h-4 w-4 text-green-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <span>No credit card required</span>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
          <svg
            className="h-4 w-4 text-green-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <span>Free forever plan</span>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
          <svg
            className="h-4 w-4 text-green-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <span>ATS Friendly</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
