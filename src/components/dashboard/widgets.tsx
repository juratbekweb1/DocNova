"use client";
import { useLanguage } from "@/components/providers/language-provider";

import Link from "next/link";
import { motion } from "motion/react";
import {
  FileText,
  Briefcase,
  Wand2,
  Trophy,
  FileBadge,
  GraduationCap,
  PencilRuler,
  Search,
  Sparkles,
} from "lucide-react";

import { Card } from "@/components/ui/card";

export function WelcomeWidget({
  user,
}: {
  user: { name?: string | null; avatar?: string | null };
}) {
  const { t } = useLanguage();

  return (
    <div className="col-span-full mb-2 pt-2">
      <p className="eyebrow">Ish stoli</p>
      <h2 className="font-display text-display-md text-foreground mt-3">
        {t.welcomeGreeting || "Xush kelibsiz"},{" "}
        <span className="italic">{user?.name?.split(" ")[0] || "User"}</span>
      </h2>
      <p className="text-foreground-secondary mt-3 max-w-2xl text-[0.9375rem] leading-relaxed">
        {t.welcomeSubtitle ||
          "Bugun qanday hujjat yaratasiz? AI yordamida professional hujjatlarni bir necha daqiqada tayyorlang."}
      </p>
    </div>
  );
}

export function StatCardsWidget() {
  const stats = [
    {
      label: "Jami hujjatlar",
      value: "12",
      icon: FileText,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      border: "border-blue-500/20",
    },
    {
      label: "ATS Balli",
      value: "87",
      icon: Trophy,
      color: "text-cyan-400",
      bg: "bg-cyan-500/10",
      border: "border-cyan-500/20",
    },
    {
      label: "Arizalar",
      value: "24",
      icon: Briefcase,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
    },
    {
      label: "AI Krediti",
      value: "68",
      icon: Wand2,
      color: "text-violet-400",
      bg: "bg-violet-500/10",
      border: "border-violet-500/20",
    },
  ];

  return (
    <div className="col-span-full mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((stat, i) => (
        <Card
          key={i}
          className={`bg-surface flex flex-col justify-between rounded-[20px] border p-6 ${stat.border} shadow-lg transition-all hover:-translate-y-1 hover:shadow-xl`}
        >
          <div className="flex items-start justify-between">
            <p className="text-sm font-medium text-slate-400">{stat.label}</p>
            <div className={`rounded-lg p-2 ${stat.bg} ${stat.color}`}>
              <stat.icon className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{stat.value}</span>
            {stat.label === "ATS Balli" && (
              <span className="text-sm font-medium text-slate-500">/100</span>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}

export function QuickCreateWidget() {
  const { t } = useLanguage();
  const items = [
    {
      title: t.toolCoursework || "Coursework Generator",
      typeId: "coursework",
      desc: t.toolCourseworkDesc || "Generate structured academic coursework automatically.",
      icon: GraduationCap,
      href: "/academic/coursework",
    },
    {
      title: "Rasm tashlash (Mustaqil ish)",
      typeId: "referat-image",
      desc: "Mavzular rasmini galereyadan yuklab, har biriga mustaqil ish yarating.",
      icon: Sparkles,
      href: "/academic/referat?mode=image",
    },
    {
      title: t.toolEssay || "Essay / Report Builder",
      typeId: "ai-writer",
      desc: t.toolEssayDesc || "Build compelling essays and detailed reports.",
      icon: PencilRuler,
      href: "/academic/essay-builder",
    },
    {
      title: t.toolApplications || "Official Applications",
      typeId: "applications",
      desc:
        t.toolApplicationsDesc || "Generate official university and workplace application forms.",
      icon: FileText,
      href: "/documents/applications",
    },
    {
      title: t.toolSlides || "Coursework-to-Slide",
      typeId: "coursework-to-slide",
      desc: t.toolSlidesDesc || "Generate PPTX presentations from your coursework.",
      icon: Sparkles,
      href: "/academic/presentation?module=coursework",
    },
    {
      title: t.toolPlagiarism || "Plagiarism Detector",
      typeId: "ai-detector",
      desc: t.toolPlagiarismDesc || "Scan your documents for plagiarism and AI text.",
      icon: Search,
      href: "/refinement/ai-detector",
    },
    {
      title: t.toolResume || "Resume Builder",
      typeId: "resume-builder",
      desc: t.toolResumeDesc || "Create ATS-friendly resumes in minutes.",
      icon: FileBadge,
      href: "/cv-builder",
    },
  ];

  return (
    <div className="col-span-full">
      <h3 className="font-display text-foreground mb-5 text-[1.625rem] leading-tight">
        {t.quickCreateTitle || "Tezkor yaratish"}
      </h3>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((item, i) => (
          <Link key={i} href={item.href}>
            <motion.div
              whileHover={{ y: -2 }}
              className="group neon-glass flex h-full cursor-pointer flex-col rounded-2xl p-5 transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5"
            >
              <div className="bg-surface-elevated text-foreground group-hover:bg-ink group-hover:text-ink-foreground dark:group-hover:bg-foreground dark:group-hover:text-background mb-5 flex h-10 w-10 items-center justify-center rounded-xl transition-colors">
                <item.icon className="h-[1.1rem] w-[1.1rem]" strokeWidth={1.6} />
              </div>
              <h4 className="text-foreground mb-1.5 text-[0.9375rem] font-medium">{item.title}</h4>
              <p className="text-foreground-secondary text-[13px] leading-relaxed">{item.desc}</p>
            </motion.div>
          </Link>
        ))}
      </div>
    </div>
  );
}
