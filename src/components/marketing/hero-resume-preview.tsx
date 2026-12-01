"use client";

import * as React from "react";
import { motion } from "motion/react";
import { HeroFloatingCard } from "./hero-floating-card";

export function HeroResumePreview() {
  return (
    <div className="relative mx-auto flex w-full max-w-[480px] justify-center [perspective:2000px] lg:mx-0">
      {/* Floating Cards */}
      <HeroFloatingCard
        text="ATS Score 96%"
        className="top-12 -left-8 sm:-left-16"
        delay={0.2}
        duration={4.5}
      />
      <HeroFloatingCard
        text="Grammar Fixed"
        className="top-32 -right-6 sm:-right-12"
        delay={0.5}
        yOffset={20}
        duration={5}
      />
      <HeroFloatingCard
        text="PDF Ready"
        className="bottom-40 -left-4 sm:-left-10"
        delay={0.8}
        yOffset={10}
        duration={4.2}
      />
      <HeroFloatingCard
        text="Recruiter Approved"
        className="-right-10 bottom-20 sm:-right-20"
        delay={1.1}
        yOffset={18}
        duration={4.8}
      />

      {/* 3D Animated Container for the Resume */}
      <motion.div
        className="relative z-10 w-full will-change-transform"
        initial={{ opacity: 0, rotateY: 12, rotateX: 5, y: 40 }}
        animate={{
          opacity: 1,
          rotateY: -4,
          rotateX: 2,
          y: [-5, 5, -5],
        }}
        transition={{
          opacity: { duration: 0.8 },
          rotateY: { duration: 1.5, type: "spring" },
          rotateX: { duration: 1.5, type: "spring" },
          y: { duration: 6, repeat: Infinity, ease: "easeInOut" },
        }}
        style={{ transformStyle: "preserve-3d" }}
      >
        <div className="relative aspect-[1/1.35] overflow-hidden rounded-lg border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl sm:p-8">
          {/* Header */}
          <div className="mb-4 border-b border-slate-200 pb-4">
            <h3 className="text-2xl font-bold tracking-tight text-slate-900">John Anderson</h3>
            <p className="mt-1 text-sm font-semibold text-slate-600">Senior Frontend Engineer</p>
          </div>

          {/* Professional Summary */}
          <div className="mb-4">
            <p className="mb-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Professional Summary
            </p>
            <p className="text-xs leading-relaxed text-slate-700">
              Detail-oriented frontend engineer with 6+ years of experience building scalable web
              applications. Adept at leveraging React, Next.js, and TypeScript to deliver performant
              and accessible user interfaces.
            </p>
          </div>

          {/* Experience */}
          <div className="mb-4">
            <p className="mb-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Experience
            </p>

            <div className="mb-3">
              <div className="mb-0.5 flex items-baseline justify-between">
                <p className="text-xs font-bold text-slate-900">Senior Software Engineer</p>
                <span className="text-[10px] text-slate-500">2022 - Present</span>
              </div>
              <p className="mb-1 text-[10px] font-semibold text-cyan-600">Stripe</p>
              <ul className="ml-1 list-inside list-disc space-y-0.5 text-[10px] leading-relaxed text-slate-700">
                <li>Spearheaded the migration of the core dashboard to Next.js App Router.</li>
                <li>
                  Improved web vitals by 40% through advanced caching and component optimization.
                </li>
              </ul>
            </div>

            <div className="mb-3">
              <div className="mb-0.5 flex items-baseline justify-between">
                <p className="text-xs font-bold text-slate-900">Frontend Engineer</p>
                <span className="text-[10px] text-slate-500">2019 - 2022</span>
              </div>
              <p className="mb-1 text-[10px] font-semibold text-cyan-600">Google</p>
              <ul className="ml-1 list-inside list-disc space-y-0.5 text-[10px] leading-relaxed text-slate-700">
                <li>Developed reusable UI components for Google Cloud Console.</li>
                <li>Mentored junior engineers and led accessibility compliance initiatives.</li>
              </ul>
            </div>
          </div>

          {/* Skills */}
          <div className="mb-4">
            <p className="mb-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Skills
            </p>
            <div className="flex flex-wrap gap-1.5">
              {["React", "Next.js", "TypeScript", "Node.js", "Tailwind CSS"].map((skill) => (
                <span
                  key={skill}
                  className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Education */}
          <div>
            <p className="mb-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Education
            </p>
            <div className="flex items-baseline justify-between">
              <p className="text-xs font-bold text-slate-900">B.S. Computer Science</p>
              <span className="text-[10px] text-slate-500">2015 - 2019</span>
            </div>
            <p className="text-[10px] text-slate-700">University of Technology</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
