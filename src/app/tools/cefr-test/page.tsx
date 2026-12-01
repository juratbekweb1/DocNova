"use client";

import React from "react";
import { useRecentTool } from "@/hooks/useRecentTool";
import { Target, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CefrTestPage() {
  useRecentTool("cefr-test", "Cefr Test", "Tools Hub", "/tools/cefr-test");

  return (
    <div className="bg-background min-h-screen px-6 py-12">
      <div className="mx-auto mt-20 flex max-w-4xl flex-col items-center justify-center space-y-8 text-center">
        <div className="bg-primary/10 border-primary/20 mb-4 inline-flex h-20 w-20 items-center justify-center rounded-full border">
          <Target className="text-primary h-10 w-10" />
        </div>
        <h1 className="text-foreground text-4xl font-extrabold">CEFR Level Test</h1>
        <p className="text-foreground-secondary max-w-2xl text-lg">
          Discover your precise English proficiency level from A1 to C2. Our adaptive AI testing
          evaluates your grammar, vocabulary, and reading comprehension in just 15 minutes.
        </p>

        <div className="mt-12 mb-12 grid w-full max-w-3xl grid-cols-1 gap-6 sm:grid-cols-3">
          <div className="bg-surface border-border flex flex-col items-center gap-2 rounded-xl border p-4">
            <CheckCircle2 className="text-primary h-6 w-6" />
            <span className="text-foreground text-sm font-medium">Adaptive Questions</span>
          </div>
          <div className="bg-surface border-border flex flex-col items-center gap-2 rounded-xl border p-4">
            <CheckCircle2 className="text-primary h-6 w-6" />
            <span className="text-foreground text-sm font-medium">Instant Results</span>
          </div>
          <div className="bg-surface border-border flex flex-col items-center gap-2 rounded-xl border p-4">
            <CheckCircle2 className="text-primary h-6 w-6" />
            <span className="text-foreground text-sm font-medium">Official CEFR Scale</span>
          </div>
        </div>

        <Button className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-10 py-6 text-lg transition-all hover:scale-105">
          Start Assessment Now
        </Button>
      </div>
    </div>
  );
}
