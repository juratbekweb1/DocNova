import Link from "next/link";
import { Check } from "lucide-react";
import type { DateRange, RangePreset } from "@/lib/admin/date-range";
import glass from "./glass.module.css";

const PRESET_LABELS: Record<RangePreset, string> = {
  today: "Bugun",
  "7d": "7 kun",
  "30d": "30 kun",
  "90d": "90 kun",
};

/**
 * Date range control: presets first, custom range after. Plain links and a GET form, so it works
 * without client JavaScript and the URL always describes what the page shows.
 */
export function RangeFilter({
  range,
  basePath,
  variant = "3d",
}: {
  range: DateRange;
  basePath: string;
  /** "glass" matches the dashboard's landing-page look: pill controls, cream selection. */
  variant?: "3d" | "glass";
}) {
  const isGlass = variant === "glass";
  const on = isGlass ? glass.segOn : "bg-blue-500/20 text-cyan-200";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <nav
        aria-label="Davr"
        className={
          isGlass
            ? `${glass.seg} flex rounded-full p-1`
            : "flex rounded-xl border border-white/10 bg-slate-900/60 p-1"
        }
      >
        {(Object.keys(PRESET_LABELS) as RangePreset[]).map((preset) => {
          const selected = range.preset === preset;
          return (
            <Link
              key={preset}
              href={`${basePath}?range=${preset}`}
              aria-current={selected ? "page" : undefined}
              className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium transition-colors ${
                isGlass ? "rounded-full" : "rounded-lg"
              } ${selected ? on : "text-slate-400 hover:bg-white/5 hover:text-slate-200"}`}
            >
              {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />}
              {PRESET_LABELS[preset]}
            </Link>
          );
        })}
      </nav>

      <form
        method="get"
        action={basePath}
        className={
          isGlass
            ? `${glass.seg} ${glass.mono} flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full p-1 pl-3 text-xs`
            : "flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/60 p-1 pl-2 text-xs"
        }
      >
        <label className="sr-only" htmlFor="range-from">
          Boshlanish sanasi
        </label>
        <input
          id="range-from"
          type="date"
          name="from"
          defaultValue={range.from}
          className="rounded-md bg-transparent px-1 py-1 text-slate-200 [color-scheme:dark] focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60"
        />
        <span className="text-slate-500">—</span>
        <label className="sr-only" htmlFor="range-to">
          Tugash sanasi
        </label>
        <input
          id="range-to"
          type="date"
          name="to"
          defaultValue={range.to}
          className="rounded-md bg-transparent px-1 py-1 text-slate-200 [color-scheme:dark] focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60"
        />
        <button
          type="submit"
          className={`px-3 py-1.5 font-sans font-medium transition-colors ${
            isGlass ? "rounded-full" : "rounded-lg"
          } ${range.preset === "custom" ? on : "text-slate-300 hover:bg-white/5"}`}
        >
          Qo&apos;llash
        </button>
      </form>
    </div>
  );
}
