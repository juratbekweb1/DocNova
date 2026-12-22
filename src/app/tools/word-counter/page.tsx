"use client";

import React, { useState } from "react";
import { useRecentTool } from "@/hooks/useRecentTool";
import { useUzText } from "@/hooks/use-uz-text";
import { Type, Clock, AlignLeft, Scissors } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function WordCounterPage() {
  const tx = useUzText();
  useRecentTool("word-counter", "Word Counter", "Tools Hub", "/tools/word-counter");

  const [text, setText] = useState("");

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, "").length;

  // Average reading speed is ~225 words per minute
  const readingTime = Math.ceil(words / 225);

  const clearText = () => setText("");

  return (
    <div className="bg-background min-h-screen px-6 py-12">
      <div className="mx-auto mt-12 flex max-w-5xl flex-col items-center justify-center">
        <div className="bg-primary/10 border-primary/20 mb-6 inline-flex h-20 w-20 items-center justify-center rounded-2xl border">
          <Type className="text-primary h-10 w-10" />
        </div>
        <h1 className="text-foreground mb-4 text-center text-4xl font-extrabold">
          {tx("So'z hisoblagich", "Word Counter")}
        </h1>
        <p className="text-foreground-secondary mb-12 max-w-2xl text-center text-lg">
          {tx(
            "Yozishingiz bilan so'zlar, belgilar soni va o'qish vaqtini ko'rsatadi.",
            "Count words, characters, and estimate reading time instantly as you type."
          )}
        </p>

        <div className="bg-surface border-border w-full rounded-3xl border p-8 shadow-lg">
          <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="bg-surface-elevated border-border rounded-2xl border p-6 text-center">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
                <AlignLeft className="h-5 w-5 text-blue-500" />
              </div>
              <h3 className="text-foreground mb-1 text-3xl font-black">{words}</h3>
              <p className="text-foreground-muted text-xs font-bold tracking-wider uppercase">
                {tx("So'zlar", "Words")}
              </p>
            </div>

            <div className="bg-surface-elevated border-border rounded-2xl border p-6 text-center">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
                <Type className="h-5 w-5 text-emerald-500" />
              </div>
              <h3 className="text-foreground mb-1 text-3xl font-black">{chars}</h3>
              <p className="text-foreground-muted text-xs font-bold tracking-wider uppercase">
                {tx("Belgilar", "Characters")}
              </p>
            </div>

            <div className="bg-surface-elevated border-border rounded-2xl border p-6 text-center">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
                <Scissors className="h-5 w-5 text-amber-500" />
              </div>
              <h3 className="text-foreground mb-1 text-3xl font-black">{charsNoSpaces}</h3>
              <p className="text-foreground-muted text-xs font-bold tracking-wider uppercase">
                {tx("Bo'sh joylarsiz", "Without Spaces")}
              </p>
            </div>

            <div className="bg-surface-elevated border-border rounded-2xl border p-6 text-center">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10">
                <Clock className="h-5 w-5 text-purple-500" />
              </div>
              <h3 className="text-foreground mb-1 text-3xl font-black">
                {readingTime}{" "}
                <span className="text-foreground-secondary text-lg font-medium">
                  {tx("daqiqa", "min")}
                </span>
              </h3>
              <p className="text-foreground-muted text-xs font-bold tracking-wider uppercase">
                {tx("O'qish vaqti", "Reading Time")}
              </p>
            </div>
          </div>

          <div className="relative">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={tx(
                "Matnni shu yerga yozing yoki joylang...",
                "Start typing or paste your text here..."
              )}
              className="bg-background border-border text-foreground focus:border-primary/50 focus:ring-primary/50 h-80 w-full resize-y rounded-2xl border p-6 text-base outline-none focus:ring-1"
            />
            {text && (
              <Button
                variant="outline"
                size="sm"
                onClick={clearText}
                className="bg-surface text-foreground-secondary absolute right-4 bottom-4 transition-colors hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-500"
              >
                {tx("Matnni tozalash", "Clear Text")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
