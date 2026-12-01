"use client";

import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { useLandingCopy } from "./landing-i18n";

const columns = [
  {
    title: "Talabalar uchun",
    links: [
      { label: "Kurs ishi", href: "/academic/coursework" },
      { label: "Diplom ishi va BMI", href: "/academic/diplom-bmi" },
      { label: "Referat", href: "/academic/referat" },
      { label: "Prezentatsiya", href: "/academic/presentation" },
      { label: "Mock test", href: "/academic/mock-test" },
    ],
  },
  {
    title: "Asboblar",
    links: [
      { label: "PDF birlashtirish", href: "/tools/merge-pdf" },
      { label: "PDF siqish", href: "/tools/compress-pdf" },
      { label: "PDF dan Word ga", href: "/tools/pdf-to-word" },
      { label: "Rezyume (CV)", href: "/cv-builder" },
      { label: "Barcha asboblar", href: "/tools" },
    ],
  },
  {
    title: "DocNova",
    links: [
      { label: "Narxlar", href: "/pricing" },
      { label: "Yordam markazi", href: "/help" },
      { label: "Do‘stlarni taklif qilish", href: "/referral" },
      { label: "Maxfiylik siyosati", href: "/privacy" },
    ],
  },
];

export function SiteFooter() {
  const c = useLandingCopy().footer;
  const keys = ["students", "tools", "company"] as const;
  const cols = columns.map((col, i) => ({
    title: c.cols[i] ?? col.title,
    links: col.links.map((link, j) => ({ ...link, label: c.links[keys[i]][j] ?? link.label })),
  }));
  return (
    <footer className="bg-surface-sunken/70">
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:px-8 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo />
            <p className="text-foreground-secondary mt-5 max-w-xs text-sm leading-relaxed">
              {c.tagline}
            </p>
            <a
              href="https://t.me/DocNovaAI_bot"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground decoration-border hover:decoration-foreground mt-6 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-[6px] transition-colors"
            >
              @DocNovaAI_bot — Telegram
            </a>
          </div>

          <nav
            aria-label="Sayt xaritasi"
            className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7 lg:col-start-6"
          >
            {cols.map((col) => (
              <div key={col.title}>
                <p className="eyebrow">{col.title}</p>
                <ul className="mt-5 space-y-3">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-foreground-secondary hover:text-foreground text-sm transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="text-foreground-muted mt-16 flex flex-col gap-3 pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} DocNova. {c.rights}
          </p>
          <p className="font-mono tracking-[0.08em]">Payme · Click · Uzum</p>
        </div>
      </div>
    </footer>
  );
}
