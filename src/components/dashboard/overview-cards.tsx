"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import {
  Shield,
  Sparkles,
  FileText,
  GraduationCap,
  Presentation,
  PenTool,
  AlertTriangle,
  Crown,
  ArrowUpRight,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { format } from "date-fns";
import type { SectionLimitStat } from "@/lib/limits";

interface OverviewCardsProps {
  subscription: {
    planSlug?: string | null;
    expiresAt?: Date | string | null;
  };
  limitsCount?: number;
  maxAi: number | "Unlimited";
  cvCount?: number;
  maxCv: number | "Unlimited";
  ieltsCount?: number;
  maxIelts: number | "Unlimited";
  courseworkUsed?: number;
  courseworkMax?: number | "Unlimited";
  sectionLimits?: SectionLimitStat[];
}

export function OverviewCards({
  subscription,
  limitsCount = 0,
  maxAi,
  cvCount = 0,
  maxCv,
  ieltsCount = 0,
  maxIelts,
  sectionLimits = [],
}: OverviewCardsProps) {
  const { t } = useLanguage();

  const formatRemaining = (used: number = 0, max: number | "Unlimited") => {
    if (max === "Unlimited") return "Cheksiz (∞)";
    const rem = Math.max(0, max - used);
    return `${rem}/${max} ta qoldi`;
  };

  const getSectionIcon = (id: string) => {
    switch (id) {
      case "coursework":
        return GraduationCap;
      case "presentation":
        return Presentation;
      case "document_generation":
        return Sparkles;
      case "resume_analysis":
        return FileText;
      case "rewrite":
        return PenTool;
      default:
        return GraduationCap;
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* 1. Active Plan */}
        <Card className="bg-surface ring-hairline relative overflow-hidden rounded-2xl border-0 shadow-sm ring-1">
          <div className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-[radial-gradient(circle,oklch(0.81_0.125_77/0.18),transparent_65%)]" />
          <CardContent className="relative z-10 flex h-full flex-col items-center justify-center p-5 text-center sm:p-6">
            <Shield className="text-gilt mb-3 h-6 w-6 shrink-0" strokeWidth={1.5} />
            <p className="text-foreground-secondary mb-1 text-xs font-medium sm:text-sm">
              {t.activePlanLabel || "Joriy Tarif"}
            </p>
            <h3 className="font-display text-foreground text-[1.75rem] leading-none whitespace-nowrap capitalize">
              {subscription.planSlug === "premium"
                ? t.planPremium || "Premium"
                : subscription.planSlug === "pro"
                  ? t.planPro || "Pro"
                  : t.planFree || "Free"}
            </h3>
            {subscription.expiresAt ? (
              <p className="text-foreground-muted mt-2 max-w-full truncate text-xs">
                Muddati: {format(new Date(subscription.expiresAt), "MMM d, yyyy")}
              </p>
            ) : (
              <Link
                href="/checkout"
                className="text-primary mt-2 inline-flex items-center gap-1 text-xs font-semibold hover:underline"
              >
                <Crown className="h-3.5 w-3.5 shrink-0" />
                <span>Tarifni oshirish</span>
              </Link>
            )}
          </CardContent>
        </Card>

        {/* 2. AI Generations */}
        <Card className="bg-surface ring-hairline relative overflow-hidden rounded-2xl border-0 shadow-sm ring-1">
          <CardContent className="flex h-full min-w-0 flex-col justify-between p-5 sm:p-6">
            <div className="mb-3 flex items-start justify-between gap-2">
              <p className="text-foreground-secondary min-w-0 truncate text-xs font-medium sm:text-sm">
                {t.aiGenerationsLabel || "AI Yaratishlar"}
              </p>
              <div className="bg-surface-elevated text-foreground-secondary shrink-0 rounded-lg p-2">
                <Sparkles className="h-4 w-4" />
              </div>
            </div>
            <h3 className="font-display text-foreground text-[2rem] leading-none whitespace-nowrap tabular-nums">
              {formatRemaining(limitsCount, maxAi)}
            </h3>
          </CardContent>
        </Card>

        {/* 3. CV Analyzer */}
        <Card className="bg-surface ring-hairline relative overflow-hidden rounded-2xl border-0 shadow-sm ring-1">
          <CardContent className="flex h-full min-w-0 flex-col justify-between p-5 sm:p-6">
            <div className="mb-3 flex items-start justify-between gap-2">
              <p className="text-foreground-secondary min-w-0 truncate text-xs font-medium sm:text-sm">
                {t.cvAnalyzerLabel || "CV Tahlili"}
              </p>
              <div className="bg-surface-elevated text-foreground-secondary shrink-0 rounded-lg p-2">
                <FileText className="h-4 w-4" />
              </div>
            </div>
            <h3 className="font-display text-foreground text-[2rem] leading-none whitespace-nowrap tabular-nums">
              {formatRemaining(cvCount, maxCv)}
            </h3>
          </CardContent>
        </Card>

        {/* 4. IELTS Mocks */}
        <Card className="bg-surface ring-hairline relative overflow-hidden rounded-2xl border-0 shadow-sm ring-1">
          <CardContent className="flex h-full min-w-0 flex-col justify-between p-5 sm:p-6">
            <div className="mb-3 flex items-start justify-between gap-2">
              <p className="text-foreground-secondary min-w-0 truncate text-xs font-medium sm:text-sm">
                {t.ieltsMocksLabel || "IELTS / Mock Test"}
              </p>
              <div className="bg-surface-elevated text-foreground-secondary shrink-0 rounded-lg p-2">
                <GraduationCap className="h-4 w-4" />
              </div>
            </div>
            <h3 className="font-display text-foreground text-[2rem] leading-none whitespace-nowrap tabular-nums">
              {formatRemaining(ieltsCount, maxIelts)}
            </h3>
          </CardContent>
        </Card>
      </div>

      {/* Section-by-Section Limit Breakdown */}
      {sectionLimits.length > 0 && (
        <Card className="bg-surface ring-hairline overflow-hidden rounded-2xl border-0 shadow-sm ring-1">
          <CardContent className="p-5 sm:p-6">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <h3 className="font-display text-foreground text-[1.5rem] leading-tight">
                  Bo&apos;limlar bo&apos;yicha limitlar statistikasi
                </h3>
                <p className="text-foreground-secondary text-xs sm:text-sm">
                  Har bir modul bo&apos;yicha joriy oylik qolgan generatsiya kvotalaringiz
                </p>
              </div>
              <Link
                href="/checkout"
                className="bg-ink text-ink-foreground dark:bg-foreground dark:text-background inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-medium whitespace-nowrap shadow-sm transition-shadow hover:shadow-md"
              >
                <Crown className="h-3.5 w-3.5 shrink-0" />
                <span>Obuna bo&apos;lish / Tarifni oshirish</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {sectionLimits.map((item) => {
                const Icon = getSectionIcon(item.id);
                const isExhausted = !item.unlimited && item.remaining <= 0;
                const percentRemaining = item.unlimited
                  ? 100
                  : item.total > 0
                    ? Math.round((item.remaining / item.total) * 100)
                    : 0;

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-xl p-4 transition-all ${
                      isExhausted
                        ? "bg-error/5 ring-error/30 ring-1"
                        : "bg-surface-elevated/60 hover:bg-surface-elevated"
                    }`}
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            isExhausted
                              ? "bg-error/10 text-error"
                              : "bg-surface text-foreground-secondary shadow-xs"
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] tracking-[0.02em] whitespace-nowrap ${
                            item.unlimited
                              ? "bg-emerald-500/15 text-emerald-400"
                              : isExhausted
                                ? "bg-red-500/15 text-red-400"
                                : percentRemaining <= 35
                                  ? "bg-amber-500/15 text-amber-400"
                                  : "bg-emerald-500/15 text-emerald-400"
                          }`}
                        >
                          {item.unlimited
                            ? "Cheksiz (∞)"
                            : `${item.remaining}/${item.total} ta qoldi`}
                        </span>
                      </div>

                      <div className="mb-3 min-w-0">
                        <Link
                          href={item.href}
                          className="text-foreground inline-flex max-w-full items-center gap-1.5 text-sm leading-snug font-medium underline-offset-4 transition-colors hover:underline"
                        >
                          <span className="break-words">{item.title}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                        </Link>
                        <p className="text-foreground-muted mt-1 text-xs">
                          Ishlatildi:{" "}
                          <span className="text-foreground font-semibold">{item.used} ta</span>
                        </p>
                      </div>
                    </div>

                    <div>
                      {/* Progress bar */}
                      <div className="bg-border/60 h-2 w-full overflow-hidden rounded-full">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            item.unlimited
                              ? "bg-emerald-500"
                              : isExhausted
                                ? "bg-red-500"
                                : percentRemaining <= 35
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                          }`}
                          style={{
                            width: `${item.unlimited ? 100 : Math.max(4, percentRemaining)}%`,
                          }}
                        />
                      </div>

                      {isExhausted && (
                        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-red-400">
                          <span className="flex items-center gap-1 font-medium">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            Limitingiz tugadi!
                          </span>
                          <Link
                            href="/checkout"
                            className="shrink-0 font-bold whitespace-nowrap underline hover:text-red-300"
                          >
                            Obuna bo&apos;lish →
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
