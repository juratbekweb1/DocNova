"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, FileCheck2, Lock, Plus, ScanSearch, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { NovaBurst, NovaStar } from "@/components/ui/nova-star";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Reveal on scroll, once. Respects reduced motion. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

function SectionLabel({ index, children }: { index: string; children: React.ReactNode }) {
  return (
    <p className="eyebrow flex items-center gap-3">
      <span>{index}</span>
      <span className="bg-border h-px w-8" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

/* -------------------------------------------------------------------------- */
/* Figures                                                                     */
/* -------------------------------------------------------------------------- */

const figures = [
  { value: "50 000+", label: "foydalanuvchi tanlovi" },
  { value: "15+", label: "manbali adabiyotlar ro‘yxati" },
  { value: "≈2 daq.", label: "referat tayyorlanish vaqti" },
  { value: "4 til", label: "o‘zbek, rus, ingliz, turk" },
];

export function FiguresStrip() {
  return (
    <section aria-label="DocNova raqamlarda" className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
      <dl className="grid grid-cols-2 gap-y-2 lg:grid-cols-4">
        {figures.map((f, i) => (
          <div
            key={f.label}
            className={cn("flex flex-col gap-2 py-6 sm:py-8", i % 2 === 1 && "pl-4 sm:pl-0")}
          >
            <dt className="text-foreground-muted order-2 text-[13px] leading-snug">{f.label}</dt>
            <dd className="font-display text-nova order-1 text-[2.25rem] leading-none tracking-[-0.02em] sm:text-5xl">
              {f.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Process                                                                     */
/* -------------------------------------------------------------------------- */

const steps = [
  {
    title: "Mavzuni yozing",
    body: "Fan, mavzu va hajmni kiriting — yoki o‘qituvchi bergan mavzular ro‘yxatini rasmga olib yuklang.",
    detail: "Mavzu · fan · bet soni",
  },
  {
    title: "Rejani tasdiqlang",
    body: "DocNova boblar va bo‘limlardan iborat reja tuzadi. Xohlasangiz o‘zgartiring, so‘ng yozishni boshlang.",
    detail: "Kirish · 3 bob · xulosa",
  },
  {
    title: "Tayyor hujjatni oling",
    body: "Titul, mundarija va adabiyotlar bilan rasmiylashtirilgan ishni Word yoki PDF formatida yuklab oling.",
    detail: "DOCX · PDF · PPTX",
  },
];

export function ProcessSection() {
  return (
    <section
      id="how"
      className="mx-auto max-w-7xl scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32 lg:px-10"
    >
      <div className="grid gap-10 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <SectionLabel index="02">Jarayon</SectionLabel>
          <h2 className="font-display text-display-lg text-foreground mt-6 text-balance">
            Uch qadam. <span className="text-nova italic">Ortiqcha hech narsa.</span>
          </h2>
          <p className="text-foreground-secondary mt-6 max-w-md text-base leading-relaxed">
            Shablon to‘ldirish, formatlash va manbalarni tartiblash bilan vaqt yo‘qotmang — bularni
            DocNova o‘z zimmasiga oladi.
          </p>
        </Reveal>

        <ol className="relative lg:col-span-7 lg:pl-8">
          <span
            aria-hidden="true"
            className="absolute top-3 bottom-3 left-[15px] w-[2px] rounded-full bg-[linear-gradient(180deg,oklch(0.6_0.2_268),oklch(0.62_0.19_310),oklch(0.8_0.14_75))] opacity-70 lg:left-[47px]"
          />
          {steps.map((step, i) => (
            <Reveal key={step.title} delay={i * 0.08}>
              <li className="relative grid grid-cols-[32px_1fr] gap-x-6 pb-12 last:pb-0">
                <span
                  style={{ ["--card-h" as string]: [268, 310, 72][i] }}
                  className="nova-card-icon relative z-10 flex h-8 w-8 items-center justify-center rounded-full font-mono text-[11px] font-semibold text-white"
                >
                  {i === steps.length - 1 ? (
                    <NovaStar className="h-3.5 w-3.5 text-white" />
                  ) : (
                    String(i + 1).padStart(2, "0")
                  )}
                </span>
                <div className="pt-0.5">
                  <h3 className="font-display text-foreground text-[1.75rem] leading-tight">
                    {step.title}
                  </h3>
                  <p className="text-foreground-secondary mt-2.5 max-w-lg leading-relaxed">
                    {step.body}
                  </p>
                  <p className="text-foreground-muted mt-4 font-mono text-[11px] tracking-[0.1em] uppercase">
                    {step.detail}
                  </p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Standards & trust                                                           */
/* -------------------------------------------------------------------------- */

const spec = [
  ["Shrift", "Times New Roman, 14 pt"],
  ["Qator oralig‘i", "1,5 interval"],
  ["Hoshiyalar", "chap 25 · o‘ng, yuqori, past 20 mm"],
  ["Tuzilma", "Titul · mundarija · kirish · boblar · xulosa"],
  ["Manbalar", "15+ manbadan iborat ro‘yxat"],
  ["Formatlar", "DOCX · PDF · PPTX"],
];

const assurances = [
  {
    icon: ScanSearch,
    title: "Antiplagiat va AI detektor",
    body: "Topshirishdan oldin matnning o‘ziga xosligini tekshiring va sertifikat oling.",
  },
  {
    icon: Lock,
    title: "Maxfiylik",
    body: "Hujjatlaringiz shaxsiy kabinetingizda saqlanadi va faqat sizga ko‘rinadi.",
  },
  {
    icon: FileCheck2,
    title: "Payme va Click orqali to‘lov",
    body: "Mahalliy to‘lov tizimlari orqali xavfsiz va tezkor hisob-kitob.",
  },
  {
    icon: Send,
    title: "Telegram bot",
    body: "Telefoningizdan ham ishlang: @DocNovaAI_bot orqali barcha bo‘limlar.",
  },
];

export function StandardsSection() {
  return (
    <section className="bg-surface-sunken/70 relative">
      <div className="mx-auto grid max-w-7xl gap-16 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-12 lg:gap-10 lg:px-10">
        <Reveal className="lg:col-span-5">
          <SectionLabel index="03">Sifat</SectionLabel>
          <h2 className="font-display text-display-lg text-foreground mt-6 text-balance">
            Akademik talablar — <span className="text-nova italic">standart sifatida.</span>
          </h2>
          <p className="text-foreground-secondary mt-6 max-w-md leading-relaxed">
            Har bir hujjat O‘zbekiston OTMlarining amaldagi rasmiylashtirish qoidalari asosida
            tayyorlanadi. Formatlashni qayta tekshirishingiz shart emas.
          </p>

          <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {assurances.map(({ icon: Icon, title, body }, i) => (
              <li key={title}>
                <span
                  style={{ ["--card-h" as string]: [268, 160, 72, 220][i] }}
                  className="nova-card-icon flex h-10 w-10 items-center justify-center rounded-xl text-white"
                >
                  <Icon className="h-[1.1rem] w-[1.1rem]" strokeWidth={1.8} />
                </span>
                <h3 className="text-foreground mt-4 text-[0.9375rem] font-semibold">{title}</h3>
                <p className="text-foreground-secondary mt-1.5 text-sm leading-relaxed">{body}</p>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.1} className="lg:col-span-6 lg:col-start-7">
          {/* Specification sheet */}
          <figure className="paper-sheet relative rounded-2xl p-7 sm:p-10 lg:rotate-[1.2deg]">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[oklch(0.45_0.17_268)] uppercase">
                Rasmiylashtirish varaqasi
              </span>
              <NovaStar className="h-3.5 w-3.5 text-[oklch(0.68_0.14_70)]" />
            </div>
            <dl className="mt-8">
              {spec.map(([k, v]) => (
                <div
                  key={k}
                  className="grid grid-cols-[minmax(0,9rem)_1fr] gap-4 border-t border-[oklch(0.22_0.025_270/0.1)] py-4 text-sm sm:grid-cols-[11rem_1fr]"
                >
                  <dt className="text-[oklch(0.48_0.025_270)]">{k}</dt>
                  <dd className="font-paper text-[0.9875rem] font-semibold text-[oklch(0.22_0.025_270)]">
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
            <figcaption className="flex items-center justify-between border-t border-[oklch(0.22_0.025_270/0.1)] pt-5 text-xs text-[oklch(0.48_0.025_270)]">
              <span>OTM talablariga muvofiq</span>
              <span className="font-mono font-semibold text-[oklch(0.55_0.13_62)] tabular-nums">
                A4 · 210 × 297
              </span>
            </figcaption>

            {/* Margin guides, like a typesetter's proof */}
          </figure>
        </Reveal>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* FAQ                                                                         */
/* -------------------------------------------------------------------------- */

const faqs = [
  {
    question: "DocNova nima va u qanday ishlaydi?",
    answer:
      "DocNova — talabalar, tadqiqotchilar va mutaxassislar uchun sun’iy intellekt platformasi. Siz mavzu va talablaringizni kiritasiz, tizim esa OTM standartlariga mos, mundarija, boblar va xulosasi bilan tayyor Word hujjatini bir necha daqiqada yaratib beradi.",
  },
  {
    question: "Kurs ishi va referatlar qanchalik aniq tayyorlanadi?",
    answer:
      "DocNova O‘zbekiston OTMlarining amaldagi standartlarini inobatga oladi. Kirish, asosiy qism, amaliy tahlillar, xulosa hamda 15 dan ortiq manbadan iborat adabiyotlar ro‘yxati avtomatik shakllantiriladi.",
  },
  {
    question: "Hujjatni yaratgandan so‘ng tahrirlash mumkinmi?",
    answer:
      "Ha. Tayyor hujjatni Word formatida yuklab olib, Microsoft Word yoki Google Docs’da xohlagancha o‘zgartirishingiz mumkin.",
  },
  {
    question: "Telegram bot orqali ham ishlatsa bo‘ladimi?",
    answer:
      "Ha. DocNova rasmiy Telegram boti (@DocNovaAI_bot) orqali telefoningizdan kurs ishi, referat va taqdimotlarni yaratib olishingiz mumkin.",
  },
];

function FaqItem({ faq, index }: { faq: (typeof faqs)[number]; index: number }) {
  const [open, setOpen] = useState(false);
  const id = `faq-panel-${index}`;
  return (
    <div className="border-hairline border-b">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={id}
        className="group flex w-full items-start justify-between gap-6 py-6 text-left sm:py-7"
      >
        <span className="font-display text-foreground group-hover:text-primary text-[1.375rem] leading-snug transition-colors sm:text-[1.625rem]">
          {faq.question}
        </span>
        <span
          className={cn(
            "bg-surface-elevated text-foreground-secondary group-hover:text-foreground mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-[transform,color] duration-300",
            open && "nova-card-icon rotate-45 text-white"
          )}
        >
          <Plus className="h-4 w-4" strokeWidth={1.6} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="overflow-hidden"
          >
            <p className="text-foreground-secondary max-w-2xl pb-7 leading-relaxed">{faq.answer}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function FaqSection() {
  return (
    <section
      id="faq"
      className="mx-auto max-w-7xl scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32 lg:px-10"
    >
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionLabel index="05">Savollar</SectionLabel>
          <h2 className="font-display text-display-md text-foreground mt-6">
            Ko‘p beriladigan savollar
          </h2>
          <p className="text-foreground-secondary mt-4 text-sm leading-relaxed">
            Javob topmadingizmi?{" "}
            <Link href="/help" className="text-foreground underline underline-offset-4">
              Yordam markaziga
            </Link>{" "}
            yozing.
          </p>
        </div>
        <div className="lg:col-span-8">
          {faqs.map((faq, i) => (
            <FaqItem key={faq.question} faq={faq} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Closing call to action                                                      */
/* -------------------------------------------------------------------------- */

export function ClosingCta() {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8 lg:px-10">
      <div className="bg-ink text-ink-foreground relative isolate overflow-hidden rounded-[1.75rem] px-7 py-16 sm:px-14 sm:py-24 dark:ring-1 dark:ring-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-1/3 -right-[10%] -z-10 aspect-square w-[70%] max-w-[640px]"
        >
          <div className="absolute inset-[28%] rounded-full bg-[radial-gradient(circle,oklch(0.81_0.125_77/0.32),transparent_66%)]" />
          <NovaBurst className="animate-nova-spin text-gilt-300 absolute inset-0 h-full w-full opacity-50" />
        </div>
        <div className="max-w-2xl">
          <p className="flex items-center gap-3 font-mono text-[11px] tracking-[0.18em] text-white/55 uppercase">
            <NovaStar className="text-gilt-300 h-3 w-3" />
            Boshlash uchun 3 ta bepul token
          </p>
          <h2 className="font-display text-display-lg mt-6">
            Keyingi ishingiz — <span className="text-gilt-300 italic">bugun tayyor.</span>
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-white/70 sm:text-lg">
            Ro‘yxatdan o‘ting va birinchi hujjatingizni bir necha daqiqada oling.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link
              href="/register"
              className="group bg-ink-foreground text-ink inline-flex h-13 items-center gap-2.5 rounded-full px-7 text-[0.9375rem] font-medium transition-colors hover:bg-white"
            >
              Bepul ro‘yxatdan o‘tish
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/pricing"
              className="text-[0.9375rem] text-white/80 underline decoration-white/30 underline-offset-[7px] transition-colors hover:text-white hover:decoration-white"
            >
              Tariflarni ko‘rish
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
