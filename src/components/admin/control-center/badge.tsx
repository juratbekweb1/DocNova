import type { ReactNode } from "react";

const TONES = {
  neutral: "border-white/10 bg-white/5 text-slate-300",
  blue: "border-blue-400/25 bg-blue-500/10 text-blue-200",
  cyan: "border-cyan-400/25 bg-cyan-500/10 text-cyan-200",
  amber: "border-amber-400/25 bg-amber-500/10 text-amber-200",
  rose: "border-rose-400/25 bg-rose-500/10 text-rose-200",
  emerald: "border-emerald-400/25 bg-emerald-500/10 text-emerald-200",
  violet: "border-violet-400/30 bg-violet-500/15 text-violet-200",
} as const;

export type BadgeTone = keyof typeof TONES;

/** A text label; tone is decoration only, the words always carry the meaning. */
export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] leading-none font-medium whitespace-nowrap ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export const ROLE_TONE: Record<string, BadgeTone> = {
  SUPER_ADMIN: "rose",
  ADMIN: "amber",
  USER: "neutral",
};

export const PLAN_TONE: Record<string, BadgeTone> = {
  FREE: "neutral",
  PRO: "amber",
  PREMIUM: "violet",
};

export function Initials({ name }: { name: string }) {
  const letters =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?";
  return (
    <span
      aria-hidden
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-blue-500/30 to-cyan-400/20 text-[11px] font-semibold text-slate-100"
    >
      {letters}
    </span>
  );
}
