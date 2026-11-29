"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  GraduationCap,
  Award,
  FileText,
  CheckSquare,
  Globe2,
  ChevronLeft,
  Sparkles,
  Presentation,
  Calculator,
  FileImage,
  Coins,
  FileCheck2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StudentSubNavProps {
  activeTab?:
    | "coursework"
    | "diplom-bmi"
    | "referat"
    | "amaliy-ish"
    | "presentation"
    | "image-topics"
    | "exam-prep"
    | "mock-test"
    | "titul-generator"
    | "tokens";
  className?: string;
}

export interface StudentSectionItem {
  id:
    | "coursework"
    | "diplom-bmi"
    | "referat"
    | "amaliy-ish"
    | "presentation"
    | "image-topics"
    | "exam-prep"
    | "mock-test"
    | "titul-generator"
    | "tokens";
  title: string;
  shortTitle: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
  isFeatured?: boolean;
}

export const STUDENT_SECTIONS: StudentSectionItem[] = [
  {
    id: "coursework",
    title: "Kurs ishi yordamchisi",
    shortTitle: "Kurs ishi",
    href: "/academic/coursework",
    icon: GraduationCap,
    badge: "15-30 bet",
  },
  {
    id: "image-topics",
    title: "Rasm orqali mavzular",
    shortTitle: "Rasm tashlash",
    href: "/academic/image-topics",
    icon: FileImage,
    badge: "AI Vision",
  },
  {
    id: "diplom-bmi",
    title: "Diplom ishi va BMI",
    shortTitle: "Diplom (BMI)",
    href: "/academic/diplom-bmi",
    icon: Award,
    badge: "BMI & Magistr",
  },
  {
    id: "amaliy-ish",
    title: "Amaliy ish va Masalalar yechimi",
    shortTitle: "Amaliy ish",
    href: "/academic/amaliy-ish",
    icon: Calculator,
    badge: "Hisob-kitob & Jadvallar",
  },
  {
    id: "presentation",
    title: "Prezentatsiya va Slaydlar",
    shortTitle: "Slaydlar (PPTX)",
    href: "/academic/presentation",
    icon: Presentation,
    badge: "PPTX & AI",
  },
  {
    id: "referat",
    title: "Mustaqil ish va Referat",
    shortTitle: "Referat & Mustaqil",
    href: "/academic/referat",
    icon: FileText,
    badge: "Tezkor",
  },
  {
    id: "exam-prep",
    title: "Hemis va Oraliq nazorat",
    shortTitle: "Hemis & Nazorat",
    href: "/academic/exam-prep",
    icon: CheckSquare,
    badge: "Hemis & Testlar",
  },
  {
    id: "mock-test",
    title: "Mock Test (Chet tillari)",
    shortTitle: "Mock Test",
    href: "/academic/mock-test",
    icon: Globe2,
    badge: "IELTS • TRKI • TÖMER",
    isFeatured: true,
  },
  {
    id: "titul-generator",
    title: "Hemis Titul Generator",
    shortTitle: "Titul Generator",
    href: "/academic/titul-generator",
    icon: FileCheck2,
    badge: "OTM Standart",
  },
  {
    id: "tokens",
    title: "Token sotib olish",
    shortTitle: "Token olish",
    href: "/academic/tokens",
    icon: Coins,
    badge: "5 000 so'mdan",
  },
];

export function StudentSubNav({ activeTab, className }: StudentSubNavProps) {
  const pathname = usePathname();

  const currentTab =
    activeTab ||
    (pathname.includes("/academic/tokens")
      ? "tokens"
      : pathname.includes("/academic/amaliy-ish")
        ? "amaliy-ish"
        : pathname.includes("/academic/image-topics")
          ? "image-topics"
          : pathname.includes("/academic/presentation")
            ? "presentation"
            : pathname.includes("/academic/mock-test")
              ? "mock-test"
              : pathname.includes("/academic/diplom-bmi")
                ? "diplom-bmi"
                : pathname.includes("/academic/referat") ||
                    pathname.includes("/academic/essay-builder")
                  ? "referat"
                  : pathname.includes("/academic/titul-generator")
                    ? "titul-generator"
                    : pathname.includes("/academic/exam-prep") ||
                        pathname.includes("/academic/hemis-nazorat")
                      ? "exam-prep"
                      : pathname.includes("/academic/coursework") || pathname === "/coursework"
                        ? "coursework"
                        : undefined);

  return (
    <div
      className={cn(
        "border-border/80 bg-background relative z-30 block w-full border-b",
        className
      )}
    >
      <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-3.5 lg:px-8">
        {/* Left: Quick Back to Hub */}
        <div className="flex shrink-0 items-center">
          <Link
            href="/academic"
            className="group text-foreground-secondary hover:bg-surface-elevated hover:text-foreground inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all"
          >
            <ChevronLeft className="text-primary h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            <span>Talabalar markazi</span>
          </Link>
        </div>

        {/* Center/Right: Horizontal Scroll Navigation Pills */}
        <nav
          className="no-scrollbar flex w-full min-w-0 flex-1 items-center gap-2 overflow-x-auto px-1 py-1.5 whitespace-nowrap"
          aria-label="Student Navigation"
        >
          {STUDENT_SECTIONS.map((item) => {
            const isActive = currentTab === item.id;
            const Icon = item.icon;

            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-all",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-primary/25 font-semibold shadow-md"
                    : "text-foreground-secondary hover:text-foreground hover:bg-surface-elevated border-border/60 bg-surface/40 border"
                )}
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5 shrink-0",
                    isActive ? "text-primary-foreground" : "text-primary"
                  )}
                />
                <span>{item.shortTitle}</span>

                {item.isFeatured ? (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase",
                      isActive
                        ? "bg-white/20 text-white"
                        : "border border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                    )}
                  >
                    <Sparkles className="h-2.5 w-2.5" />3 ta til
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
