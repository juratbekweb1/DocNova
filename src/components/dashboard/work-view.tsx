"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Copy, Download, Loader2 } from "lucide-react";
import { PagedAcademicDocument } from "@/components/academic/paged-academic-document";
import { useLanguage } from "@/components/providers/language-provider";
import { useToast } from "@/hooks/use-toast";
import { formatWorkDate, workTexts } from "@/lib/work-kinds";
import type { SavedWork } from "@/lib/saved-works";
import { downloadSavedWork } from "./work-download";

/** A saved work on A4 sheets, with its Word file one click away. */
export function WorkView({ work }: { work: SavedWork }) {
  const { lang, uzScript } = useLanguage();
  const { toast } = useToast();
  const texts = workTexts(lang, uzScript);
  const [downloading, setDownloading] = useState(false);
  const text = work.markdown ?? "";

  const download = async () => {
    setDownloading(true);
    try {
      await downloadSavedWork(work);
    } catch {
      toast({ title: texts.failed, variant: "destructive" });
    } finally {
      setDownloading(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: texts.copied });
    } catch {
      toast({ title: texts.failed, variant: "destructive" });
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <Link
        href="/dashboard/documents"
        className="text-foreground-secondary hover:text-foreground inline-flex h-10 items-center gap-2 text-sm transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        {texts.back}
      </Link>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">{texts.kinds[work.kind]}</p>
          <h1 className="text-foreground mt-2 text-2xl leading-snug font-semibold break-words sm:text-3xl">
            {work.title}
          </h1>
          <p className="text-foreground-secondary mt-3 flex items-center gap-2 text-sm">
            <CalendarDays className="h-4 w-4" />
            {texts.made}: {formatWorkDate(work.createdAt, lang)}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={download}
            disabled={downloading}
            className="bg-foreground text-background flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {texts.word}
          </button>
          <button
            type="button"
            onClick={copy}
            className="bg-surface-elevated text-foreground flex h-11 items-center gap-2 rounded-full px-5 text-sm transition-opacity hover:opacity-90"
          >
            <Copy className="h-4 w-4" />
            {texts.copy}
          </button>
        </div>
      </div>

      <PagedAcademicDocument markdown={text} />
    </div>
  );
}
