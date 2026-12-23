"use client";

import React, { useState } from "react";
import Link from "next/link";
import { GalleryImageLink } from "@/components/academic/gallery-image-link";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Brain,
  MessagesSquare,
  Calculator,
  CheckCircle2,
  CheckSquare,
  Coins,
  Download,
  Eye,
  FileCode2,
  FileText,
  Files,
  GraduationCap,
  Globe2,
  History,
  ImagePlus,
  KeyRound,
  LayoutGrid,
  LayoutTemplate,
  Minimize2,
  Presentation,
  QrCode,
  ShieldCheck,
  Sparkles,
  Type,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { NovaStar } from "@/components/ui/nova-star";
import { TiltCard, TiltIcon } from "@/components/ui/tilt-card";
import { useLandingCopy } from "./landing-i18n";

type Tab = "students" | "services";

type StudentModule = {
  id: string;
  title: string;
  description: string;
  meta: string;
  badge?: string;
  href: string;
  cta: string;
  imageHref?: string;
  icon: React.ElementType;
  /** OKLCH hue of this card's colour */
  hue: number;
  featured?: boolean;
  /** Spans the whole row (placed after the token card), laid out like the featured card. */
  wide?: boolean;
  points?: string[];
};

const studentModules: StudentModule[] = [
  {
    id: "coursework",
    title: "Kurs ishi",
    description:
      "Titul varag‘i, avtomatik mundarija, kirish, uch bob, xulosa va OTM talablariga mos adabiyotlar ro‘yxati bilan to‘liq akademik ish.",
    meta: "15 · 19 · 25 · 30 bet — Word va PDF",
    badge: "Eng ko‘p tanlanadi",
    href: "/academic/coursework",
    hue: 268,
    cta: "Kurs ishini boshlash",
    imageHref: "/academic/coursework?mode=image",
    icon: GraduationCap,
    featured: true,
    points: ["Titul va mundarija", "3 bob + xulosa", "15+ adabiyot", "Antiplagiat hisoboti"],
  },
  {
    id: "diplom-bmi",
    title: "Diplom ishi va BMI",
    description:
      "Dolzarblik, obyekt va predmet, metodologiya hamda amaliy tahlil bilan to‘liq ilmiy apparat.",
    meta: "40–80 bet — ilmiy yangilik va reja",
    badge: "Ilmiy daraja",
    href: "/academic/diplom-bmi",
    hue: 72,
    cta: "BMI tuzish",
    imageHref: "/academic/diplom-bmi?mode=image",
    icon: Award,
  },
  {
    id: "referat",
    title: "Mustaqil ish va referat",
    description:
      "Fan bo‘yicha mustaqil topshiriq, referat va ilmiy tezislar — taxminan ikki daqiqada.",
    meta: "3–15 bet — Word (.docx)",
    href: "/academic/referat",
    hue: 160,
    cta: "Referat tayyorlash",
    imageHref: "/academic/referat?mode=image",
    icon: FileText,
  },
  {
    id: "amaliy-ish",
    title: "Amaliy ish va masalalar",
    description:
      "Statistika, ekonometrika va aniq fanlardan bosqichma-bosqich yechim, jadval, diagramma va Excel formulalari.",
    meta: "1–4 masala — jadval, grafik, Excel",
    href: "/academic/amaliy-ish",
    hue: 225,
    cta: "Amaliy ish tayyorlash",
    imageHref: "/academic/amaliy-ish?mode=image",
    icon: Calculator,
  },
  {
    id: "presentation",
    title: "Prezentatsiya",
    description:
      "Himoya uchun slaydlar: har bir slaydga tezislar va komissiya oldida so‘zlash uchun ma’ruzachi matni.",
    meta: "8–100 slayd — PPTX va PDF",
    href: "/academic/presentation",
    hue: 32,
    cta: "Slaydlar yaratish",
    imageHref: "/academic/presentation?mode=image",
    icon: Presentation,
  },
  {
    id: "exam-prep",
    title: "Imtihonga tayyorgarlik",
    description:
      "Bilet savollariga yechimlar, variantli testlar va tushuntirishlar bilan sessiyaga tayyorlaning.",
    meta: "Biletlar · testlar · konspekt",
    href: "/academic/exam-prep",
    hue: 310,
    cta: "Tayyorlanishni boshlash",
    imageHref: "/academic/exam-prep?mode=image",
    icon: CheckSquare,
  },
  {
    id: "mock-test",
    title: "Mock test",
    description:
      "Ingliz, rus yoki turk tilida test topshiring va AI orqali Band / CEFR darajangiz hisobotini oling.",
    meta: "IELTS · TRKI · TÖMER",
    href: "/academic/mock-test",
    hue: 195,
    cta: "Tilni tanlash",
    icon: Globe2,
  },
  {
    id: "ai-chat",
    title: "AI Chat",
    description:
      "O‘qish va akademik yozuv bo‘yicha savollaringizga darhol javob: mavzuni sodda tushuntiradi, reja tuzadi, matnni ilmiy uslubga keltiradi va suhbatni eslab qoladi.",
    meta: "Savol-javob — 24/7",
    badge: "Yangi",
    href: "/ai-chat",
    hue: 72,
    cta: "Chatni ochish",
    icon: MessagesSquare,
    wide: true,
    points: [
      "Mavzuni tushuntirish",
      "Reja va kirish",
      "Matnni tahrirlash",
      "Suhbatni eslab qoladi",
    ],
  },
];

const coreServices = [
  {
    title: "AI rezyume (CV) yaratuvchi",
    description: "Zamonaviy shablonlar, qulay muharrir va bir bosishda PDF yoki Word eksport.",
    meta: "20+ dizayn",
    href: "/cv-builder",
    hue: 268,
    icon: LayoutTemplate,
  },
  {
    title: "Karyera va suhbat maslahatchisi",
    description: "Rezyumeni kuchaytirish va suhbatdan o‘tish bo‘yicha doimiy AI maslahatchi.",
    meta: "24/7",
    href: "/ai-chat",
    hue: 300,
    icon: Brain,
  },
  {
    title: "Xorijiy tillar va mock test",
    description: "IELTS / CEFR darajasini aniqlash va suhbatlarga jonli tayyorgarlik.",
    meta: "3 til",
    href: "/mock-test",
    hue: 195,
    icon: ShieldCheck,
  },
  {
    title: "AI yozuvchi va muharrir",
    description: "Rezyume, motivatsion xat va ilmiy ishlar uchun toza, ta’sirli matn.",
    meta: "3× tezroq",
    href: "/features/ai-writing",
    hue: 72,
    icon: Sparkles,
  },
  {
    title: "ATS tizimlariga moslashtirish",
    description: "Kompaniyalarning HR filtrlaridan o‘tadigan xalqaro formatlash.",
    meta: "HR standart",
    href: "/features/ats-formatting",
    hue: 160,
    icon: CheckCircle2,
  },
  {
    title: "Bir bosishda eksport",
    description: "Yuqori sifatli PDF yoki tahrirlanadigan Word (.docx) — bir necha soniyada.",
    meta: "PDF · DOCX",
    href: "/features/exports",
    hue: 225,
    icon: Download,
  },
  {
    title: "Jonli ko‘rinish",
    description: "Har bir o‘zgarishni tayyor hujjat ko‘rinishida darhol kuzating.",
    meta: "Real vaqt",
    href: "/features/preview",
    hue: 32,
    icon: Eye,
  },
  {
    title: "Professional shablonlar",
    description: "Barcha sohalar uchun xalqaro darajadagi andozalar to‘plami.",
    meta: "20+ shablon",
    href: "/features/templates",
    hue: 340,
    icon: LayoutGrid,
  },
  {
    title: "Versiyalar tarixi",
    description:
      "CV nusxalarini nom berib saqlang, solishtiring va eskisini bir bosishda qaytaring.",
    meta: "CV nusxalari",
    href: "/features/versions",
    hue: 250,
    icon: History,
  },
];

const quickTools = [
  { title: "PDF birlashtirish", href: "/tools/merge-pdf", icon: Files },
  { title: "PDF siqish", href: "/tools/compress-pdf", icon: Minimize2 },
  { title: "PDF dan Word ga", href: "/tools/pdf-to-word", icon: FileCode2 },
  { title: "So‘z hisoblagich", href: "/tools/word-counter", icon: Type },
  { title: "QR generator", href: "/tools/qr-generator", icon: QrCode },
  { title: "Parol generator", href: "/tools/password-generator", icon: KeyRound },
];

function ModuleCard({
  module,
  index,
  imageLabel,
}: {
  module: StudentModule;
  index: number;
  imageLabel: string;
}) {
  const Icon = module.icon;
  const isLarge = module.featured || module.wide;
  return (
    <TiltCard
      hue={module.hue}
      max={isLarge ? 4 : 7}
      className={cn(
        module.featured && "md:col-span-2",
        module.wide && "md:col-span-2 lg:col-span-3"
      )}
    >
      <article
        className={cn(
          "group relative isolate flex h-full flex-col p-6 sm:p-7",
          isLarge && "md:p-9"
        )}
      >
        <NovaStar className="text-gilt absolute top-6 right-6 h-3 w-3 scale-50 opacity-0 transition-all duration-500 group-hover:scale-100 group-hover:opacity-100" />

        <div className="flex items-center gap-3">
          <span className="text-foreground-muted font-mono text-[11px] tracking-[0.14em]">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="bg-border h-px w-6" aria-hidden="true" />
          {module.badge && (
            <span className="font-mono text-[10px] tracking-[0.16em] text-[oklch(0.5_0.15_var(--card-h))] uppercase dark:text-[oklch(0.8_0.12_var(--card-h))]">
              {module.badge}
            </span>
          )}
        </div>

        <div
          className={cn(
            "mt-6 flex flex-1 flex-col",
            isLarge && "md:grid md:grid-cols-[1.25fr_1fr] md:gap-10"
          )}
        >
          <div className="flex flex-col">
            {/* Phones: icon and title share a row, so the stack of cards stays short. */}
            <div className="flex items-center gap-4 sm:block">
              <TiltIcon>
                <Icon className="h-5 w-5" strokeWidth={1.7} />
              </TiltIcon>
              <h3
                className={cn(
                  "font-display text-foreground leading-[1.1] tracking-[-0.01em] sm:mt-5",
                  isLarge ? "text-[1.75rem] sm:text-[2.5rem]" : "text-[1.5rem] sm:text-[1.625rem]"
                )}
              >
                {module.title}
              </h3>
            </div>
            <p className="text-foreground-secondary mt-3 text-[0.9375rem] leading-relaxed">
              {module.description}
            </p>
            <p className="text-foreground-muted mt-4 font-mono text-[11px] tracking-[0.04em]">
              {module.meta}
            </p>
          </div>

          {isLarge && module.points && (
            <ul className="mt-6 hidden self-end md:mt-0 md:block">
              {module.points.map((point) => (
                <li
                  key={point}
                  className="border-hairline text-foreground-secondary flex items-center justify-between border-b py-3 text-sm"
                >
                  <span>{point}</span>
                  <NovaStar className="text-gilt h-2.5 w-2.5" />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          {/* Stretched link: its ::after covers the whole card (the <article> is the
              positioned ancestor), so a click anywhere on the card opens this section.
              The link itself must stay unpositioned for that to work. */}
          <Link
            href={module.href}
            className="nova-card-cta inline-flex items-center gap-2 rounded-full px-[18px] py-2.5 text-sm font-semibold after:absolute after:inset-0 after:z-[1] after:rounded-2xl after:content-['']"
          >
            <span>{module.cta}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover/card:translate-x-0.5" />
          </Link>
          {module.imageHref && (
            <GalleryImageLink
              href={module.imageHref}
              className="text-foreground-muted hover:text-foreground relative z-[2] inline-flex items-center gap-1.5 text-sm transition-colors"
            >
              <ImagePlus className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{imageLabel}</span>
            </GalleryImageLink>
          )}
        </div>
      </article>
    </TiltCard>
  );
}

function TokenCard() {
  const c = useLandingCopy().services.token;
  return (
    <article className="bg-ink text-ink-foreground relative flex flex-col overflow-hidden rounded-2xl p-6 shadow-lg sm:p-7 dark:ring-1 dark:ring-white/10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,oklch(0.81_0.125_77/0.28),transparent_65%)]"
      />
      <div className="flex items-center gap-3">
        <Coins className="text-gilt-300 h-4 w-4" strokeWidth={1.6} />
        <span className="font-mono text-[10px] tracking-[0.16em] text-white/60 uppercase">
          {c.label}
        </span>
      </div>
      <h3 className="font-display mt-6 text-[1.75rem] leading-[1.1]">
        {c.titleA} <span className="text-gilt-300 italic">{c.titleEm}</span>
      </h3>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-white/70">{c.body}</p>
      <Link
        href="/academic/tokens"
        className="bg-gilt-300 text-ink hover:bg-gilt-200 mt-auto inline-flex w-fit items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-colors max-md:mt-7"
      >
        <span>{c.cta}</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </article>
  );
}

export function ServicesGridSection() {
  const c = useLandingCopy().services;
  const modules = studentModules.map((m) => ({ ...m, ...c.modules[m.id] }));
  const tools = quickTools.map((tool, i) => ({ ...tool, title: c.tools[i] ?? tool.title }));
  const core = coreServices.map((service, i) => ({ ...service, ...c.core[i] }));
  const [activeTab, setActiveTab] = useState<Tab>("students");
  const pillRef = React.useRef<HTMLSpanElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const pillFrom = React.useRef<DOMRect | null>(null);

  const openTab = (tab: Tab) => {
    if (tab === activeTab) return;
    pillFrom.current = pillRef.current?.getBoundingClientRect() ?? null;
    setActiveTab(tab);
  };

  // After a switch the pill slides over from the old tab and the new cards fade in.
  React.useLayoutEffect(() => {
    const from = pillFrom.current;
    const pill = pillRef.current;
    pillFrom.current = null;
    if (!from || !pill?.animate) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = pill.getBoundingClientRect();
    pill.animate(
      [
        {
          transform: `translateX(${from.left - to.left}px) scaleX(${from.width / to.width})`,
          transformOrigin: "left",
        },
        { transform: "none", transformOrigin: "left" },
      ],
      { duration: 380, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" }
    );
    panelRef.current?.animate(
      [
        { opacity: 0, transform: "translateY(12px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 350, easing: "cubic-bezier(0.25, 1, 0.5, 1)" }
    );
  }, [activeTab]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const checkHash = () => {
      if (window.location.hash === "#students") setActiveTab("students");
      else if (window.location.hash === "#services") setActiveTab("services");
    };
    checkHash();
    window.addEventListener("hashchange", checkHash);
    return () => window.removeEventListener("hashchange", checkHash);
  }, []);

  const tabs: { id: Tab; label: string }[] = [
    { id: "students", label: c.tabStudents },
    { id: "services", label: c.tabServices },
  ];

  return (
    <section className="relative mx-auto w-full max-w-7xl px-5 py-24 sm:px-8 sm:py-32 lg:px-10">
      {/* Header */}
      <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="eyebrow flex items-center gap-3">
            <span>01</span>
            <span className="bg-border h-px w-8" aria-hidden="true" />
            <span>{c.label}</span>
          </p>
          <h2 className="font-display text-display-lg text-foreground mt-6 text-balance">
            {c.titleA} <span className="text-nova italic">{c.titleEm}</span> {c.titleB}
          </h2>
        </div>
        <div className="lg:col-span-5">
          <p className="text-foreground-secondary text-base leading-relaxed lg:text-[1.0625rem]">
            {c.lead}
          </p>
          <GalleryImageLink
            href="/academic/referat?mode=image"
            className="text-foreground mt-5 inline-flex items-center gap-2 text-sm font-medium"
          >
            <ImagePlus className="h-4 w-4" strokeWidth={1.6} />
            <span className="decoration-border hover:decoration-foreground underline decoration-1 underline-offset-[6px]">
              {c.image}
            </span>
          </GalleryImageLink>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Bo‘limlar"
        className="bg-surface-elevated mt-14 flex w-full items-stretch gap-1 rounded-2xl p-1 sm:inline-flex sm:w-auto sm:rounded-full"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          // "Talabalar uchun (7 ta bo‘lim)" → name + a small count badge, so the label fits on one line on phones.
          const parts = tab.label.match(/^(.*?)\s*\((\d+)[^)]*\)\s*$/);
          const name = parts ? parts[1] : tab.label;
          const count = parts?.[2];
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={tab.label}
              onClick={() => openTab(tab.id)}
              className={cn(
                "relative flex-1 rounded-xl px-3 py-2.5 text-[13px] leading-tight font-medium whitespace-nowrap transition-colors sm:flex-none sm:rounded-full sm:px-5",
                active ? "text-foreground" : "text-foreground-muted hover:text-foreground"
              )}
            >
              {active && (
                <span
                  ref={pillRef}
                  className="bg-surface absolute inset-0 rounded-xl shadow-sm sm:rounded-full"
                />
              )}
              <span className="relative inline-flex items-center justify-center gap-2">
                {name}
                {count && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "rounded-full px-1.5 py-px font-mono text-[10px] tabular-nums transition-colors",
                      active ? "bg-primary/15 text-primary" : "bg-foreground/10"
                    )}
                  >
                    {count}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {activeTab === "students" ? (
        <div key="students" ref={panelRef} className="mt-10">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {modules
              .filter((module) => !module.wide)
              .map((module, i) => (
                <ModuleCard key={module.id} module={module} index={i} imageLabel={c.image} />
              ))}
            <TokenCard />
            {modules
              .filter((module) => module.wide)
              .map((module, i) => (
                <ModuleCard
                  key={module.id}
                  module={module}
                  index={modules.length - 1 + i}
                  imageLabel={c.image}
                />
              ))}
          </div>

          {/* Quick tools */}
          <div className="mt-20">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h3 className="font-display text-foreground text-[1.75rem]">{c.toolsTitle}</h3>
              <Link
                href="/tools"
                className="text-foreground-secondary hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
              >
                {c.toolsAll}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <li key={tool.href}>
                    <Link
                      href={tool.href}
                      className="group bg-surface ring-hairline flex h-full flex-col gap-6 rounded-2xl p-5 shadow-xs ring-1 transition-shadow hover:shadow-md"
                    >
                      <Icon
                        className="text-foreground-muted group-hover:text-foreground h-5 w-5 transition-colors"
                        strokeWidth={1.5}
                      />
                      <span className="text-foreground flex items-center justify-between gap-2 text-sm font-medium">
                        {tool.title}
                        <ArrowUpRight className="text-foreground-muted h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : (
        <div key="services" ref={panelRef} className="mt-10">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {core.map((service, i) => {
              const Icon = service.icon;
              return (
                <li key={service.href}>
                  <TiltCard hue={service.hue}>
                    <Link href={service.href} className="group flex h-full flex-col p-7">
                      <div className="flex items-center justify-between">
                        <TiltIcon>
                          <Icon className="h-5 w-5" strokeWidth={1.7} />
                        </TiltIcon>
                        <span className="text-foreground-muted font-mono text-[11px] tracking-[0.12em]">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <h3 className="font-display text-foreground mt-8 text-[1.5rem] leading-tight">
                        {service.title}
                      </h3>
                      <p className="text-foreground-secondary mt-2.5 text-sm leading-relaxed">
                        {service.description}
                      </p>
                      <div className="mt-auto flex items-center justify-between pt-7">
                        <span className="font-mono text-[11px] tracking-[0.08em] text-[oklch(0.5_0.15_var(--card-h))] uppercase dark:text-[oklch(0.8_0.12_var(--card-h))]">
                          {service.meta}
                        </span>
                        <ArrowUpRight className="text-foreground-muted group-hover:text-foreground h-4 w-4 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                    </Link>
                  </TiltCard>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
