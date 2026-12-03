import type { ReactNode } from "react";
import { AlertTriangle, Inbox } from "lucide-react";
import { computeDelta } from "./format";

/** Glass card used by every block of the control center. */
export function Panel({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-white/10 bg-slate-900/60 p-5 shadow-[0_1px_0_rgba(255,255,255,0.04)_inset] backdrop-blur-md ${className}`}
    >
      {(title || action) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold text-slate-100">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-slate-400">{description}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function SectionError({ what }: { what: string }) {
  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-3 text-xs text-rose-200"
    >
      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
      {what} yuklanmadi. Sahifani yangilab ko&apos;ring; xato server logiga yozildi.
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-xs text-slate-400">
      <Inbox className="h-5 w-5 text-slate-500" aria-hidden />
      {children}
    </div>
  );
}

/** Period-over-period change, with a word as well as the arrow so it never relies on color. */
export function DeltaBadge({
  current,
  previous,
  higherIsBetter = true,
}: {
  current: number;
  previous: number;
  /** false for costs and errors: a rise is then shown in the warning tone. */
  higherIsBetter?: boolean;
}) {
  const delta = computeDelta(current, previous);
  if (delta.kind === "none") {
    return <span className="text-xs text-slate-500">oldingi davrda ham 0</span>;
  }
  if (delta.kind === "new") {
    return <span className="text-xs text-cyan-300">oldingi davrda 0 edi</span>;
  }
  const rounded = Math.round(Math.abs(delta.percent) * 10) / 10;
  const text = `${rounded.toString().replace(".", ",")}%`;
  if (delta.direction === "flat") {
    return <span className="text-xs text-slate-400">≈ o&apos;zgarishsiz</span>;
  }
  const up = delta.direction === "up";
  const good = up === higherIsBetter;
  return (
    <span className={`text-xs font-medium ${good ? "text-emerald-300" : "text-amber-300"}`}>
      {up ? "▲" : "▼"} {text} {up ? "o'sish" : "kamayish"}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  comparison,
  note,
  higherIsBetter,
}: {
  label: string;
  value: string;
  comparison?: { current: number; previous: number };
  note?: string;
  higherIsBetter?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur-md">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-50 tabular-nums">
        {value}
      </p>
      <div className="mt-1.5 flex min-h-4 flex-wrap items-center gap-x-2 gap-y-0.5">
        {comparison && <DeltaBadge {...comparison} higherIsBetter={higherIsBetter} />}
        {note && <span className="text-[11px] text-slate-500">{note}</span>}
      </div>
    </div>
  );
}
