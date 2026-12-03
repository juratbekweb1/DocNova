"use client";

import { useLanguage } from "@/components/providers/language-provider";
import { Wand2, Edit3, AlignLeft, Sparkles, Languages, CheckSquare } from "lucide-react";
import { Card } from "@/components/ui/card";
import Link from "next/link";

export default function AIToolsPage() {
  const { t } = useLanguage();

  const tools = [
    {
      name: t.toolImproveWriting || "Improve Writing",
      desc: t.toolImproveWritingDesc || "Paste text and AI improves its professional tone.",
      icon: Edit3,
      href: "/academic/essay-builder",
    },
    {
      name: t.toolGenSummary || "Generate Summary",
      desc: t.toolGenSummaryDesc || "Generate a strong professional summary.",
      icon: AlignLeft,
      href: "/documents/resume-builder",
    },
    {
      name: t.toolGenExp || "Generate Experience",
      desc: t.toolGenExpDesc || "Turn simple notes into strong resume bullets.",
      icon: Sparkles,
      href: "/documents/resume-builder",
    },
    {
      name: t.toolGenCover || "Generate Cover Letter",
      desc: t.toolGenCoverDesc || "Generate a personalized cover letter.",
      icon: Wand2,
      href: "/documents/applications",
    },
    {
      name: t.toolAtsAnalyzer || "ATS Analyzer",
      desc: t.toolAtsAnalyzerDesc || "Analyze your resume against ATS requirements.",
      icon: CheckSquare,
      href: "/dashboard/ats-analyzer",
    },
    {
      name: t.toolTranslate || "Translate",
      desc: t.toolTranslateDesc || "Translate documents preserving professional tone.",
      icon: Languages,
      href: "/tools",
    },
  ];

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div>
        <h2 className="text-foreground text-3xl font-bold tracking-tight">
          {t.aiToolsTitle || "AI Tools Center"}
        </h2>
        <p className="text-foreground-secondary mt-1">
          {t.aiToolsDesc || "Supercharge your career documents with powerful AI assistants."}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool, i) => (
          <Link key={i} href={tool.href}>
            <Card className="premium-card hover:border-primary/50 group h-full cursor-pointer p-6 transition-colors">
              <div className="mb-4 flex items-center gap-4">
                <div className="bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground flex h-12 w-12 items-center justify-center rounded-lg transition-colors">
                  <tool.icon className="h-6 w-6" />
                </div>
                <h3 className="text-foreground text-lg font-semibold">{tool.name}</h3>
              </div>
              <p className="text-foreground-secondary text-sm">{tool.desc}</p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
