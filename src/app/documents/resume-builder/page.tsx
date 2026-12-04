"use client";

import React from "react";
import { useRecentTool } from "@/hooks/useRecentTool";
import {
  FileText,
  Wand2,
  Search,
  ArrowRight,
  LayoutTemplate,
  Sparkles,
  ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function ResumeBuilderPage() {
  useRecentTool("resume-builder", "Resume Builder", "Tools Hub", "/tools/resume-builder");

  return (
    <div className="bg-background min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl">
        {/* Back Link */}
        <div className="mb-6">
          <Link
            href="/dashboard"
            className="border-border bg-surface text-foreground-secondary hover:text-foreground hover:bg-surface-elevated inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
          >
            <ChevronLeft className="h-4 w-4" /> Boshqaruv paneli
          </Link>
        </div>

        <div className="mt-6 flex flex-col items-center justify-center text-center">
          <div className="bg-primary/10 border-primary/20 text-primary mb-6 inline-flex h-20 w-20 items-center justify-center rounded-2xl border">
            <FileText className="h-10 w-10" />
          </div>
          <h1 className="text-foreground mb-4 text-3xl font-extrabold sm:text-4xl">
            Rezyume (CV) Yaratuvchi
          </h1>
          <p className="text-foreground-secondary mb-10 max-w-2xl text-base sm:text-lg">
            Sanoqli daqiqalarda xalqaro ATS talablariga mos, professional va chiroyli rezyume
            yarating. Interaktiv konstruktordan foydalaning yoki AI yordamida shakllantiring.
          </p>

          <div className="mb-8 grid w-full grid-cols-1 gap-6 md:grid-cols-3">
            {/* Option 1: Direct CV Builder */}
            <div className="bg-surface border-primary/40 hover:border-primary flex flex-col items-center justify-between rounded-2xl border-2 p-6 text-center shadow-lg transition-all hover:-translate-y-1">
              <div>
                <div className="bg-primary/10 text-primary mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl">
                  <LayoutTemplate className="h-6 w-6" />
                </div>
                <h3 className="text-foreground mb-2 text-lg font-bold">Interaktiv Konstruktor</h3>
                <p className="text-foreground-secondary mb-6 text-xs leading-relaxed">
                  Har bir bo&apos;limni qadam-baqadam to&apos;ldiring, real vaqtda dizaynni
                  ko&apos;ring va PDF yuklab oling.
                </p>
              </div>
              <Link href="/cv-builder" className="w-full">
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground w-full font-bold shadow-md">
                  Konstruktorni ochish <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              </Link>
            </div>

            {/* Option 2: AI Auto-Generate */}
            <div className="bg-surface border-border hover:border-primary/50 flex flex-col items-center justify-between rounded-2xl border p-6 text-center transition-all hover:-translate-y-1">
              <div>
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
                  <Wand2 className="h-6 w-6" />
                </div>
                <h3 className="text-foreground mb-2 text-lg font-bold">AI bilan Yaratish</h3>
                <p className="text-foreground-secondary mb-6 text-xs leading-relaxed">
                  Tajribangiz va yo&apos;nalishingiz haqida qisqacha ma&apos;lumot bering, AI
                  barchasini tayyorlaydi.
                </p>
              </div>
              <Link href="/dashboard/documents/new" className="w-full">
                <Button
                  variant="outline"
                  className="border-border bg-surface-elevated hover:bg-border/50 text-foreground w-full"
                >
                  <Sparkles className="text-primary mr-1.5 h-4 w-4" /> AI Generator
                </Button>
              </Link>
            </div>

            {/* Option 3: Templates Gallery */}
            <div className="bg-surface border-border hover:border-primary/50 flex flex-col items-center justify-between rounded-2xl border p-6 text-center transition-all hover:-translate-y-1">
              <div>
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                  <Search className="h-6 w-6" />
                </div>
                <h3 className="text-foreground mb-2 text-lg font-bold">Shablonlar To&apos;plami</h3>
                <p className="text-foreground-secondary mb-6 text-xs leading-relaxed">
                  Barcha kasblar va OTM bitiruvchilari uchun moslashtirilgan tayyor dizaynlarni
                  tanlang.
                </p>
              </div>
              <Link href="/dashboard/templates" className="w-full">
                <Button
                  variant="outline"
                  className="border-border bg-surface-elevated hover:bg-border/50 text-foreground w-full"
                >
                  Shablonlarni ko&apos;rish
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
