"use client";

import React from "react";
import { useRecentTool } from "@/hooks/useRecentTool";
import { GraduationCap, Headphones, BookOpen, PenTool, Mic, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function IeltsMockPage() {
  useRecentTool("ielts-mock", "Ielts Mock", "Tools Hub", "/tools/ielts-mock");

  const sections = [
    { title: "Listening", icon: Headphones, duration: "40 mins", questions: 40 },
    { title: "Reading", icon: BookOpen, duration: "60 mins", questions: 40 },
    { title: "Writing", icon: PenTool, duration: "60 mins", tasks: 2 },
    { title: "Speaking", icon: Mic, duration: "11-14 mins", parts: 3 },
  ];

  return (
    <div className="bg-background min-h-screen px-6 py-12">
      <div className="mx-auto max-w-5xl space-y-12">
        <div className="space-y-4 text-center">
          <div className="bg-primary/10 border-primary/20 mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl border">
            <GraduationCap className="text-primary h-8 w-8" />
          </div>
          <h1 className="text-foreground text-3xl font-bold">IELTS Mock Test</h1>
          <p className="text-foreground-secondary mx-auto max-w-2xl">
            Experience a full-length IELTS simulation. Receive instant AI-generated band scores and
            detailed feedback for all four sections.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {sections.map((section, idx) => (
            <div
              key={idx}
              className="bg-surface border-border hover:border-primary/50 rounded-2xl border p-6 transition-colors"
            >
              <div className="mb-4 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-surface-elevated border-border rounded-lg border p-3">
                    <section.icon className="text-primary h-5 w-5" />
                  </div>
                  <h3 className="text-foreground text-lg font-bold">{section.title}</h3>
                </div>
              </div>
              <div className="text-foreground-secondary mb-6 flex items-center gap-4 text-sm">
                <span>⏱ {section.duration}</span>
                <span>•</span>
                <span>
                  {section.questions
                    ? `${section.questions} Questions`
                    : section.tasks
                      ? `${section.tasks} Tasks`
                      : `${section.parts} Parts`}
                </span>
              </div>
              <Button className="bg-surface-elevated hover:bg-primary/20 hover:text-primary border-border w-full border transition-colors">
                Start Practice <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>

        <div className="bg-surface-elevated border-border mt-12 flex flex-col items-center justify-center rounded-2xl border p-8 text-center">
          <h2 className="text-foreground mb-2 text-xl font-bold">Ready for the full simulation?</h2>
          <p className="text-foreground-secondary mb-6">
            Take all sections back-to-back under timed conditions.
          </p>
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-8 py-6 transition-all hover:scale-105">
            Start Full Mock Test
          </Button>
        </div>
      </div>
    </div>
  );
}
