"use client";

import React from "react";
import { useRecentTool } from "@/hooks/useRecentTool";
import { BookOpen, Calculator, Clock, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SatPracticePage() {
  useRecentTool("sat-practice", "Sat Practice", "Tools Hub", "/tools/sat-practice");

  return (
    <div className="bg-background min-h-screen px-6 py-12">
      <div className="mx-auto max-w-5xl space-y-12">
        <div className="space-y-4 text-center">
          <div className="bg-primary/10 border-primary/20 mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl border">
            <BookOpen className="text-primary h-8 w-8" />
          </div>
          <h1 className="text-foreground text-3xl font-bold">Digital SAT Practice</h1>
          <p className="text-foreground-secondary mx-auto max-w-2xl">
            Prepare for the new Digital SAT with our adaptive mock exams. Get detailed explanations
            and track your score improvements.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Reading & Writing */}
          <div className="bg-surface border-border hover:border-primary/50 group flex flex-col items-center rounded-2xl border p-8 text-center transition-all">
            <div className="bg-surface-elevated border-border group-hover:bg-primary/10 mb-6 rounded-full border p-4 transition-colors">
              <BookOpen className="text-primary h-8 w-8" />
            </div>
            <h3 className="text-foreground mb-3 text-xl font-bold">Reading & Writing</h3>
            <p className="text-foreground-secondary mb-6 flex-1">
              64 questions across two modules. Practice vocabulary in context, text analysis, and
              standard English conventions.
            </p>
            <div className="text-foreground-muted mb-8 flex items-center gap-4 text-sm">
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" /> 64 mins
              </span>
            </div>
            <Button className="bg-surface-elevated hover:bg-primary hover:text-primary-foreground border-border group-hover:border-primary w-full border transition-colors">
              <Play className="mr-2 h-4 w-4" /> Start Section
            </Button>
          </div>

          {/* Math */}
          <div className="bg-surface border-border hover:border-primary/50 group flex flex-col items-center rounded-2xl border p-8 text-center transition-all">
            <div className="bg-surface-elevated border-border group-hover:bg-primary/10 mb-6 rounded-full border p-4 transition-colors">
              <Calculator className="text-primary h-8 w-8" />
            </div>
            <h3 className="text-foreground mb-3 text-xl font-bold">Math</h3>
            <p className="text-foreground-secondary mb-6 flex-1">
              44 questions across two modules. Test your algebra, advanced math, problem-solving,
              and data analysis skills.
            </p>
            <div className="text-foreground-muted mb-8 flex items-center gap-4 text-sm">
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" /> 70 mins
              </span>
            </div>
            <Button className="bg-surface-elevated hover:bg-primary hover:text-primary-foreground border-border group-hover:border-primary w-full border transition-colors">
              <Play className="mr-2 h-4 w-4" /> Start Section
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
