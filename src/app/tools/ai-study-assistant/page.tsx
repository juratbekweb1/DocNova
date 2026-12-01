"use client";

import React from "react";
import { useRecentTool } from "@/hooks/useRecentTool";
import { BrainCircuit, UploadCloud, FileText, LayoutList } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AiStudyAssistantPage() {
  useRecentTool(
    "ai-study-assistant",
    "Ai Study Assistant",
    "Tools Hub",
    "/tools/ai-study-assistant"
  );

  return (
    <div className="bg-background min-h-screen px-6 py-12">
      <div className="mx-auto mt-16 flex max-w-4xl flex-col items-center justify-center">
        <div className="bg-primary/10 border-primary/20 mb-6 inline-flex h-20 w-20 items-center justify-center rounded-2xl border">
          <BrainCircuit className="text-primary h-10 w-10" />
        </div>
        <h1 className="text-foreground mb-4 text-center text-4xl font-extrabold">
          AI Study Assistant
        </h1>
        <p className="text-foreground-secondary mb-12 max-w-2xl text-center text-lg">
          Upload your textbooks, lecture notes, or PDFs. Our AI will automatically generate
          summaries, flashcards, and practice quizzes to help you learn faster.
        </p>

        <div className="bg-surface border-border hover:border-primary/50 group flex w-full max-w-2xl cursor-pointer flex-col items-center justify-center rounded-3xl border border-dashed p-12 text-center transition-colors">
          <div className="bg-surface-elevated border-border group-hover:bg-primary/10 mb-4 rounded-full border p-4 transition-all group-hover:scale-110">
            <UploadCloud className="text-foreground-muted group-hover:text-primary h-8 w-8 transition-colors" />
          </div>
          <h3 className="text-foreground mb-2 text-lg font-bold">Upload Document</h3>
          <p className="text-foreground-muted mb-6 text-sm">
            Drag and drop your PDF, DOCX, or TXT files here, or click to browse.
          </p>
          <Button className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-8 py-2">
            Choose File
          </Button>
        </div>

        <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="bg-surface-elevated border-border flex items-start gap-4 rounded-2xl border p-6">
            <div className="bg-surface border-border rounded border p-2">
              <FileText className="text-primary h-5 w-5" />
            </div>
            <div>
              <h4 className="text-foreground text-sm font-bold">Smart Summaries</h4>
              <p className="text-foreground-secondary mt-1 text-xs">
                Get the key points in seconds.
              </p>
            </div>
          </div>
          <div className="bg-surface-elevated border-border flex items-start gap-4 rounded-2xl border p-6">
            <div className="bg-surface border-border rounded border p-2">
              <LayoutList className="text-primary h-5 w-5" />
            </div>
            <div>
              <h4 className="text-foreground text-sm font-bold">Auto Flashcards</h4>
              <p className="text-foreground-secondary mt-1 text-xs">
                Memorize terms easily with AI cards.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
