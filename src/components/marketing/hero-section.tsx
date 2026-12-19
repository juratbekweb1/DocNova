"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, MessagesSquare } from "lucide-react";
import { NovaBurst, NovaStar } from "@/components/ui/nova-star";
import { useLandingCopy } from "./landing-i18n";

const EASE = [0.16, 1, 0.3, 1] as const;

const contents = [
  ["Kirish", "3"],
  ["I bob. Nazariy asoslar", "5"],
  ["1.1. Asosiy tushunchalar", "5"],
  ["1.2. Xorijiy tajriba", "9"],
  ["II bob. Amaliy tahlil", "14"],
  ["III bob. Takomillashtirish", "22"],
  ["Xulosa", "29"],
  ["Adabiyotlar ro‘yxati", "31"],
];

const progress = [
  { label: "Titul va mundarija", done: true },
  { label: "Kirish", done: true },
  { label: "I bob", done: true },
  { label: "II bob", done: false },
];

/**
 * The hero specimen: a title page and a contents page, as DocNova writes them,
 * with the nova rising behind. Sized with container units so it scales as one piece.
 */
function DocumentSpecimen() {
  const reduce = useReducedMotion();
  const c = useLandingCopy();
  const rise = (delay: number, rotate = 0) =>
    reduce
      ? { initial: false as const }
      : {
          initial: { opacity: 0, y: 28, rotate: rotate * 0.4 },
          animate: { opacity: 1, y: 0, rotate },
          transition: { duration: 1.1, delay, ease: EASE },
        };

  return (
    <div className="@container relative mx-auto mt-[12%] aspect-[1/1.02] w-full max-w-[560px] lg:mt-[8%]">
      {/* Contents page (behind) */}
      <motion.div
        {...rise(0.25, 5)}
        style={reduce ? { rotate: 5 } : undefined}
        className="paper-sheet animate-doc-float absolute top-[4%] right-[2%] w-[58%] origin-bottom-left rounded-[1.4cqw] p-[5.5cqw]"
      >
        <p className="font-paper text-nova-600 dark:text-nova-300 text-center text-[2.4cqw] font-bold tracking-[0.2em]">
          MUNDARIJA
        </p>
        <ul className="mt-[4cqw] space-y-[1.9cqw]">
          {contents.map(([title, page]) => (
            <li
              key={title}
              className="font-paper text-foreground flex items-baseline gap-[1cqw] text-[1.9cqw]"
            >
              <span
                className={
                  title.startsWith("1.")
                    ? "text-foreground-muted pl-[2.5cqw]"
                    : /bob/.test(title)
                      ? "text-nova-600 dark:text-nova-300 font-bold"
                      : "font-semibold"
                }
              >
                {title}
              </span>
              <span className="border-foreground-muted/40 mb-[0.4cqw] flex-1 border-b border-dotted" />
              <span className="text-gilt-700 dark:text-gilt-300 font-bold tabular-nums">
                {page}
              </span>
            </li>
          ))}
        </ul>
      </motion.div>

      {/* The nova, rising between the pages */}
      <motion.div
        {...(reduce
          ? { initial: false as const }
          : {
              initial: { opacity: 0, scale: 0.6 },
              animate: { opacity: 1, scale: 1 },
              transition: { duration: 1.6, delay: 0.45, ease: EASE },
            })}
        className="pointer-events-none absolute top-[-25%] left-[23%] h-[60%] w-[60%]"
      >
        <div className="animate-nova-breathe absolute inset-[28%] rounded-full bg-[radial-gradient(circle,oklch(0.81_0.125_77/0.42),transparent_66%)] dark:bg-[radial-gradient(circle,oklch(0.81_0.125_77/0.34),transparent_66%)]" />
        <NovaBurst className="animate-nova-spin text-gilt-600 dark:text-gilt-300 absolute inset-0 h-full w-full opacity-75" />
        <NovaStar className="text-gilt-500 dark:text-gilt-200 absolute top-1/2 left-1/2 h-[15%] w-[15%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_0_14px_oklch(0.81_0.125_77/0.7)]" />
      </motion.div>

      {/* Title page (front) */}
      <motion.div
        {...rise(0.1, -3)}
        style={reduce ? { rotate: -3 } : undefined}
        className="paper-sheet animate-doc-float absolute top-[12%] left-[4%] flex aspect-[1/1.414] w-[56%] origin-bottom-right flex-col rounded-[1.4cqw] px-[5cqw] py-[5.5cqw] text-center [animation-delay:-2s]"
      >
        <p className="font-paper text-foreground-secondary text-[1.55cqw] leading-snug font-bold tracking-[0.06em] uppercase">
          O‘zbekiston Respublikasi
          <br />
          Oliy ta’lim, fan va innovatsiyalar vazirligi
        </p>
        <p className="font-paper text-nova-600 dark:text-nova-300 mt-[2.2cqw] text-[1.5cqw] tracking-[0.04em] uppercase">
          Iqtisodiyot fakulteti
        </p>

        <div className="my-auto">
          <p className="font-paper bg-[linear-gradient(100deg,oklch(0.5_0.22_295),oklch(0.55_0.17_235))] bg-clip-text text-[4.6cqw] font-bold tracking-[0.14em] text-transparent dark:bg-[linear-gradient(100deg,oklch(0.82_0.13_300),oklch(0.85_0.12_215))]">
            KURS ISHI
          </p>
          <div className="mx-auto mt-[2cqw] h-[0.35cqw] w-[12cqw] rounded-full bg-[linear-gradient(90deg,oklch(0.68_0.2_300),oklch(0.78_0.14_215))]" />
          <p className="font-paper text-foreground-secondary mt-[2.4cqw] text-[1.85cqw] leading-snug">
            Mavzu:{" "}
            <span className="text-foreground font-semibold italic">
              Raqamli iqtisodiyot sharoitida
            </span>
            <br />
            <span className="text-foreground font-semibold italic">
              kichik biznesni rivojlantirish
            </span>
          </p>
        </div>

        <div className="font-paper text-foreground-muted space-y-[0.8cqw] text-left text-[1.5cqw]">
          <p>
            Bajardi:{" "}
            <span className="bg-border-strong/30 inline-block h-[0.9cqw] w-[13cqw] align-middle" />
          </p>
          <p>
            Ilmiy rahbar:{" "}
            <span className="bg-border-strong/30 inline-block h-[0.9cqw] w-[10cqw] align-middle" />
          </p>
        </div>
        <p className="font-paper text-foreground-muted mt-[3cqw] text-[1.5cqw] font-semibold">
          Toshkent — 2026
        </p>
      </motion.div>

      {/* Live generation status */}
      <motion.div
        {...(reduce
          ? { initial: false as const }
          : {
              initial: { opacity: 0, y: 16 },
              animate: { opacity: 1, y: 0 },
              transition: { duration: 0.9, delay: 0.7, ease: EASE },
            })}
        className="paper-sheet animate-doc-float absolute right-[3%] bottom-[3%] w-[48%] rounded-[2cqw] p-[3.2cqw] [animation-delay:-4s]"
      >
        <div className="flex items-center justify-between">
          <span className="text-gilt-700 dark:text-gilt-300 font-mono text-[1.75cqw] tracking-[0.14em] uppercase">
            {c.hero.writing}
          </span>
          <span className="text-nova font-mono text-[1.9cqw] font-semibold tabular-nums">72%</span>
        </div>
        <div className="bg-surface-sunken mt-[1.8cqw] h-[0.7cqw] overflow-hidden rounded-full">
          <motion.div
            className="h-full rounded-full bg-[linear-gradient(90deg,oklch(0.58_0.2_268),oklch(0.6_0.2_310),oklch(0.8_0.14_75))] shadow-[0_0_12px_oklch(0.6_0.2_290/0.6)]"
            initial={reduce ? false : { width: "8%" }}
            animate={{ width: "72%" }}
            transition={{ duration: 2.4, delay: 0.9, ease: EASE }}
          />
        </div>
        <ul className="mt-[2.4cqw] space-y-[1.4cqw]">
          {progress.map((step, i) => (
            <li
              key={i}
              className="text-foreground-secondary flex items-center justify-between text-[2.05cqw]"
            >
              <span className={step.done ? "" : "text-foreground font-medium"}>
                {c.hero.steps[i] ?? step.label}
              </span>
              {step.done ? (
                <span className="flex h-[3cqw] w-[3cqw] items-center justify-center rounded-full bg-[oklch(0.64_0.13_160/0.18)]">
                  <Check
                    className="h-[2cqw] w-[2cqw] text-[oklch(0.6_0.14_160)]"
                    strokeWidth={2.6}
                  />
                </span>
              ) : (
                <span className="relative flex h-[1.4cqw] w-[1.4cqw]">
                  <span className="bg-gilt absolute inset-0 animate-ping rounded-full opacity-60" />
                  <span className="bg-gilt relative h-full w-full rounded-full" />
                </span>
              )}
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}

export function HeroSection() {
  const reduce = useReducedMotion();
  const c = useLandingCopy();
  // CSS entrance (works before hydration); globals.css honours reduced motion.
  const delay = (seconds: number) => ({ animationDelay: `${seconds}s` });

  return (
    <section className="relative mx-auto max-w-7xl px-5 pt-10 pb-16 sm:px-8 sm:pt-16 lg:px-10 lg:pt-20 lg:pb-24">
      <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6 xl:col-span-6">
          <p className="animate-rise eyebrow flex items-center gap-3">
            <NovaStar className="text-gilt h-3 w-3" />
            <span>{c.hero.eyebrow}</span>
          </p>

          <h1
            style={delay(0.08)}
            className="animate-rise font-display text-display-xl text-foreground mt-7 text-balance"
          >
            {c.hero.titleA}
            {"\u00a0"}—{" "}
            <span className="text-nova relative inline-block italic">
              {c.hero.titleB}
              <svg
                aria-hidden="true"
                viewBox="0 0 300 12"
                preserveAspectRatio="none"
                className="text-gilt absolute -bottom-[0.06em] left-0 h-[0.14em] w-full"
              >
                <motion.path
                  d="M2 8 C 70 2, 150 2, 298 6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.2, delay: 0.7, ease: EASE }}
                />
              </svg>
            </span>
          </h1>

          <p
            style={delay(0.16)}
            className="animate-rise text-foreground-secondary mt-7 max-w-xl text-[1.0625rem] leading-relaxed sm:text-lg"
          >
            {c.hero.lead}
          </p>

          <div
            style={delay(0.24)}
            className="animate-rise mt-9 flex flex-wrap items-center gap-x-6 gap-y-4"
          >
            <Link
              href="/academic"
              className="group bg-ink text-ink-foreground dark:bg-foreground dark:text-background inline-flex h-13 items-center gap-2.5 rounded-full px-7 text-[0.9375rem] font-medium shadow-md transition-[box-shadow,transform] duration-300 hover:shadow-lg active:translate-y-px"
            >
              {c.hero.primary}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/ai-chat"
              className="border-gilt/50 bg-gilt/10 text-foreground hover:bg-gilt/20 inline-flex h-13 items-center gap-2.5 rounded-full border px-6 text-[0.9375rem] font-medium transition-colors"
            >
              <MessagesSquare className="text-gilt h-4 w-4" />
              {c.hero.aiChat}
              <span className="bg-gilt text-background rounded-full px-2 py-0.5 text-[10px] font-bold uppercase">
                {c.hero.newBadge}
              </span>
            </Link>
            <a
              href="#how"
              className="text-foreground group inline-flex items-center gap-2 text-[0.9375rem] font-medium"
            >
              <span className="decoration-border-strong/50 group-hover:decoration-foreground underline decoration-1 underline-offset-[7px] transition-colors">
                {c.hero.secondary}
              </span>
            </a>
          </div>

          <ul
            style={delay(0.32)}
            className="animate-rise text-foreground-muted mt-12 flex flex-wrap gap-x-6 gap-y-2.5 text-[13px]"
          >
            {c.hero.bullets.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Check className="text-foreground-secondary h-3.5 w-3.5" strokeWidth={2} />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6 xl:col-span-6">
          <DocumentSpecimen />
        </div>
      </div>
    </section>
  );
}
