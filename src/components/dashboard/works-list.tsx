"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Calculator,
  CalendarDays,
  Download,
  FileBadge,
  FileText,
  FolderOpen,
  GraduationCap,
  Loader2,
  Microscope,
  PencilRuler,
  PlusCircle,
  Presentation,
  ScrollText,
  Trash2,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { formatWorkDate, WORK_KINDS, workTexts, type WorkKind } from "@/lib/work-kinds";
import type { WorkListItem } from "@/lib/saved-works";
import { downloadSavedWork } from "./work-download";

const LOOKS: Record<WorkKind, { icon: LucideIcon; tone: string }> = {
  coursework: { icon: GraduationCap, tone: "bg-amber-400/15 text-amber-300" },
  independent: { icon: BookOpen, tone: "bg-sky-400/15 text-sky-300" },
  referat: { icon: ScrollText, tone: "bg-teal-400/15 text-teal-300" },
  diploma: { icon: Trophy, tone: "bg-orange-400/15 text-orange-300" },
  article: { icon: Microscope, tone: "bg-violet-400/15 text-violet-300" },
  practical: { icon: Calculator, tone: "bg-emerald-400/15 text-emerald-300" },
  slides: { icon: Presentation, tone: "bg-rose-400/15 text-rose-300" },
  essay: { icon: PencilRuler, tone: "bg-fuchsia-400/15 text-fuchsia-300" },
  exam: { icon: FileBadge, tone: "bg-lime-400/15 text-lime-300" },
  cv: { icon: FileText, tone: "bg-blue-400/15 text-blue-300" },
  other: { icon: FileText, tone: "bg-slate-400/15 text-slate-300" },
};

const ACTION =
  "text-foreground-secondary hover:bg-surface-elevated hover:text-foreground flex h-10 items-center gap-1.5 rounded-full px-3 text-sm transition-colors disabled:opacity-60";

function useWorkTexts() {
  const { lang, uzScript } = useLanguage();
  return { lang, texts: workTexts(lang, uzScript) };
}

function WorkRow({ work, onRemoved }: { work: WorkListItem; onRemoved?: (id: string) => void }) {
  const { lang, texts } = useWorkTexts();
  const { toast } = useToast();
  const [busy, setBusy] = useState<"word" | "remove" | null>(null);
  const [asking, setAsking] = useState(false);
  const { icon: Icon, tone } = LOOKS[work.kind];

  const run = async (name: "word" | "remove", job: () => Promise<unknown>) => {
    setBusy(name);
    try {
      await job();
    } catch {
      toast({ title: texts.failed, variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  const download = () =>
    run("word", async () => {
      const res = await fetch(`/api/works/${work.id}`, { cache: "no-store" });
      if (!res.ok) throw new Error("not found");
      await downloadSavedWork((await res.json()).work);
    });

  const remove = () =>
    run("remove", async () => {
      const res = await fetch(`/api/works/${work.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("not removed");
      onRemoved?.(work.id);
    });

  return (
    <li className="flex flex-col gap-3 px-2 py-4 shadow-[inset_0_-1px_0_var(--hairline)] last:shadow-none sm:flex-row sm:items-center sm:px-3">
      <Link href={work.href} className="group flex min-w-0 flex-1 items-start gap-4">
        <span
          className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", tone)}
        >
          <Icon className="h-5 w-5" strokeWidth={1.7} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-foreground line-clamp-2 font-medium break-words underline-offset-4 group-hover:underline">
            {work.title}
          </span>
          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px]">
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", tone)}>
              {texts.kinds[work.kind]}
            </span>
            <span className="text-foreground-secondary flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatWorkDate(work.createdAt, lang)}
            </span>
          </span>
        </span>
      </Link>

      {asking ? (
        <div className="flex flex-wrap items-center gap-2 pl-15 sm:pl-0">
          <span className="text-foreground text-sm">{texts.removeAsk}</span>
          <button
            type="button"
            onClick={remove}
            disabled={busy !== null}
            className="flex h-10 items-center rounded-full bg-red-500/20 px-4 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/30 disabled:opacity-60"
          >
            {texts.yes}
          </button>
          <button type="button" onClick={() => setAsking(false)} className={ACTION}>
            {texts.no}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1 pl-12 sm:pl-0">
          <Link href={work.href} className={ACTION}>
            <FolderOpen className="h-4 w-4" />
            {texts.open}
          </Link>
          {work.hasText ? (
            <button type="button" onClick={download} disabled={busy !== null} className={ACTION}>
              {busy === "word" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {texts.word}
            </button>
          ) : null}
          {onRemoved ? (
            <button
              type="button"
              onClick={() => setAsking(true)}
              aria-label={`${texts.remove}: ${work.title}`}
              className={cn(ACTION, "w-10 justify-center px-0 hover:text-red-300")}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      )}
    </li>
  );
}

function NoWorks() {
  const { texts } = useWorkTexts();
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
        <FolderOpen className="h-7 w-7" strokeWidth={1.5} />
      </span>
      <h3 className="text-foreground text-lg font-semibold">{texts.emptyTitle}</h3>
      <p className="text-foreground-secondary mt-2 max-w-sm text-sm leading-relaxed">
        {texts.emptyText}
      </p>
      <StartLink className="mt-6" />
    </div>
  );
}

function StartLink({ className }: { className?: string }) {
  const { texts } = useWorkTexts();
  return (
    <Link
      href="/academic"
      className={cn(
        "bg-foreground text-background inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-medium transition-opacity hover:opacity-90",
        className
      )}
    >
      <PlusCircle className="h-4 w-4" />
      {texts.create}
    </Link>
  );
}

/** The latest works on the panel's first page. */
export function RecentWorks({ works }: { works: WorkListItem[] }) {
  const { texts } = useWorkTexts();
  return (
    <section className="neon-glass rounded-2xl p-5 hover:transform-none lg:p-7">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-foreground text-[1.625rem] leading-tight">
          {texts.recent}
        </h2>
        {works.length > 0 ? (
          <Link
            href="/dashboard/documents"
            className="text-foreground-secondary hover:text-foreground text-sm transition-colors"
          >
            {texts.viewAll} <span aria-hidden="true">&rarr;</span>
          </Link>
        ) : null}
      </div>
      {works.length > 0 ? (
        <ul>
          {works.map((work) => (
            <WorkRow key={work.id} work={work} />
          ))}
        </ul>
      ) : (
        <NoWorks />
      )}
    </section>
  );
}

/** "Mening ishlarim": every finished work, newest first, with a filter by kind. */
export function WorksPage({ works: loaded }: { works: WorkListItem[] }) {
  const { texts } = useWorkTexts();
  const [works, setWorks] = useState(loaded);
  const [picked, setPicked] = useState<WorkKind | null>(null);

  const kinds = WORK_KINDS.map((kind) => ({
    kind,
    count: works.filter((work) => work.kind === kind).length,
  })).filter(({ count }) => count > 0);
  // Removing the last work of the picked kind shows all of them again.
  const filter = kinds.some(({ kind }) => kind === picked) ? picked : null;
  const shown = filter ? works.filter((work) => work.kind === filter) : works;

  const chip = (label: string, count: number, kind: WorkKind | null) => (
    <button
      key={kind ?? "all"}
      type="button"
      onClick={() => setPicked(kind)}
      aria-pressed={filter === kind}
      className={cn(
        "flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm transition-colors",
        filter === kind
          ? "bg-foreground text-background font-medium"
          : "bg-surface-elevated text-foreground-secondary hover:text-foreground"
      )}
    >
      {label} <span className="opacity-70">{count}</span>
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-display-md text-foreground">{texts.title}</h1>
          <p className="text-foreground-secondary mt-2 max-w-xl text-[0.9375rem] leading-relaxed">
            {texts.subtitle}
          </p>
        </div>
        {works.length > 0 ? <StartLink className="self-start sm:self-auto" /> : null}
      </div>

      {kinds.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          {chip(texts.all, works.length, null)}
          {kinds.map(({ kind, count }) => chip(texts.kinds[kind], count, kind))}
        </div>
      ) : null}

      <div className="neon-glass rounded-2xl p-3 hover:transform-none sm:p-5">
        {shown.length > 0 ? (
          <ul>
            {shown.map((work) => (
              <WorkRow
                key={work.id}
                work={work}
                onRemoved={(id) => setWorks((all) => all.filter((item) => item.id !== id))}
              />
            ))}
          </ul>
        ) : (
          <NoWorks />
        )}
      </div>
    </div>
  );
}
