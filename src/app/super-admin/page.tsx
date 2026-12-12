import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Activity, CircleDollarSign, FileText, Sparkles } from "lucide-react";
import { getAdminActor } from "@/lib/admin/authz";
import { parseDateRange } from "@/lib/admin/date-range";
import { getDashboardData, type Comparison } from "@/lib/admin/queries/dashboard";
import { getFeatureLabel } from "@/lib/super-admin-analytics";
import { AdminShell } from "@/components/admin/control-center/admin-shell";
import { RangeFilter } from "@/components/admin/control-center/range-filter";
import { SectionError } from "@/components/admin/control-center/panel";
import { ActivityChart } from "@/components/admin/control-center/activity-chart";
import styles from "@/components/admin/control-center/glass.module.css";
import {
  computeDelta,
  formatDateTime,
  formatDay,
  formatInt,
  formatPercent,
  formatUsd,
  formatUzs,
} from "@/components/admin/control-center/format";

export const dynamic = "force-dynamic";

const PROVIDER_LABELS: Record<string, string> = {
  PAYME: "Payme",
  CLICK: "Click",
  PAYX: "PayX",
};

const ITEM_LABELS: Record<string, string> = {
  SUBSCRIPTION: "Obuna",
  TOKEN_PACK: "Token paketi",
};

/** Fixed order and colors for the plan bar, whatever the counts. */
const PLANS = [
  { plan: "FREE", label: "Bepul", color: "#4f8cff", text: "text-slate-300" },
  { plan: "PRO", label: "Pro", color: "#e9b85c", text: "text-[#f4d08a]" },
  { plan: "PREMIUM", label: "Premium", color: "#7dd3fc", text: "text-[#bae6fd]" },
] as const;

type Tone = "up" | "down" | "";

/** Period-over-period change in a few characters ("▲ 12%"); the arrow carries the meaning. */
function shortDelta(value: Comparison, higherIsBetter = true): { text: string; tone: Tone } {
  const delta = computeDelta(value.current, value.previous);
  if (delta.kind === "none") return { text: "—", tone: "" };
  if (delta.kind === "new") return { text: "▲ yangi", tone: higherIsBetter ? "up" : "down" };
  if (delta.direction === "flat") return { text: "= 0%", tone: "" };
  const up = delta.direction === "up";
  return {
    text: `${up ? "▲" : "▼"} ${formatPercent(Math.abs(delta.percent))}`,
    tone: up === higherIsBetter ? "up" : "down",
  };
}

/** The same change, spelled out for the hero's pill. */
function longDelta(value: Comparison): { text: string; tone: Tone } {
  const delta = computeDelta(value.current, value.previous);
  if (delta.kind === "none") return { text: "oldingi davrda ham 0", tone: "" };
  if (delta.kind === "new") return { text: "▲ oldingi davrda 0 edi", tone: "up" };
  if (delta.direction === "flat") return { text: "oldingi davr bilan teng", tone: "" };
  const up = delta.direction === "up";
  return {
    text: `${up ? "▲ +" : "▼ −"}${formatPercent(Math.abs(delta.percent))} oldingi davrga`,
    tone: up ? "up" : "down",
  };
}

const toneClass = (tone: Tone) => (tone === "up" ? styles.up : tone === "down" ? styles.down : "");

/** Current value as a share of the larger of this and the previous period, for a meter. */
function versusPrevious(value: Comparison): number {
  const top = Math.max(value.current, value.previous);
  return top > 0 ? value.current / top : 0;
}

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

function PlanTag({ plan }: { plan: string }) {
  const tone = plan === "PRO" ? styles.tagPro : plan === "PREMIUM" ? styles.tagPremium : "";
  const label = plan === "FREE" ? "BEPUL" : plan;
  return (
    <span
      className={`${styles.tag} ${styles.mono} ${tone} inline-block rounded-full px-2 py-0.5 text-[10px]`}
    >
      {label}
    </span>
  );
}

function Avatar({ name, gold }: { name: string; gold?: boolean }) {
  return (
    <span
      className={`${gold ? styles.avGold : styles.avBlue} flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl text-[12.5px] font-bold text-white`}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/** Running total, so the hero line shows money building up over the period. */
function runningTotal(values: number[]): number[] {
  let sum = 0;
  return values.map((v) => (sum += v));
}

/** Price-like line from a series: a smooth gold-to-blue line with a soft fill under it. */
function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values, 0);
  if (values.length < 2 || max <= 0) return null;
  const w = 260;
  const h = 70;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 6 - (v / max) * (h - 12)]);
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  const last = pts[pts.length - 1];
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="pointer-events-none absolute right-7 bottom-6 hidden h-[70px] w-[260px] md:block"
      aria-hidden
    >
      <defs>
        <linearGradient id="spark-line" x1="0" x2="1">
          <stop offset="0" stopColor="#4f8cff" />
          <stop offset="1" stopColor="#f4d08a" />
        </linearGradient>
        <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f8cff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#4f8cff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line.join(" ")} L${w} ${h} L0 ${h}Z`} fill="url(#spark-fill)" />
      <path d={line.join(" ")} stroke="url(#spark-line)" strokeWidth="2.5" fill="none" />
      <circle cx={last[0]} cy={last[1]} r="4" fill="#f4d08a" />
    </svg>
  );
}

function HeroStat({
  value,
  label,
  note,
  tone = "",
}: {
  value: string;
  label: string;
  note: string;
  tone?: Tone;
}) {
  return (
    <div className={`${styles.split} min-w-0 border-l px-4 py-6 first:border-l-0 sm:px-6 lg:py-8`}>
      <p className="text-3xl leading-none font-bold tracking-tight text-[#e9b85c] tabular-nums sm:text-[40px]">
        {value}
      </p>
      <p className="mt-2.5 text-[13px] text-slate-400">{label}</p>
      <p className={`mt-1.5 text-xs ${tone ? toneClass(tone) : "text-[#7dd3fc]"}`}>{note}</p>
    </div>
  );
}

function OrbCard({
  index,
  topic,
  gold,
  icon,
  label,
  value,
  meter,
  caption,
  delta,
  delay,
}: {
  index: string;
  topic: string;
  gold?: boolean;
  icon: ReactNode;
  label: string;
  value: string;
  /** 0–1 */
  meter: number;
  caption: string;
  delta?: { text: string; tone: Tone };
  delay: string;
}) {
  return (
    <div
      className={`${styles.glass} ${styles.tilt} ${styles.rise} ${gold ? styles.tGold : styles.tBlue} ${delay} p-5 transition-transform duration-500 sm:p-[22px]`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`${styles.mono} text-[11px] tracking-[0.2em] text-[#5f6685] uppercase`}>
            {index} — {topic}
          </p>
          <p className="mt-4 text-[13.5px] text-slate-400">{label}</p>
          <p className="mt-0.5 text-[38px] leading-tight font-bold tracking-tight text-white tabular-nums">
            {value}
          </p>
        </div>
        <span
          className={`${styles.sphere} ${gold ? styles.sphereGold : styles.sphereBlue} flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full text-white`}
          aria-hidden
        >
          {icon}
        </span>
      </div>
      <div
        className={`${styles.meter} mt-3.5 h-1.5 overflow-hidden rounded-full`}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(meter * 100)}
        aria-label={caption}
      >
        <div
          className={`${gold ? styles.meterGold : styles.meterBlue} h-full rounded-full`}
          style={{ width: `${Math.max(meter > 0 ? 3 : 0, Math.min(1, meter) * 100)}%` }}
        />
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-3 text-xs">
        <span className="truncate text-[#5f6685]">{caption}</span>
        {delta && (
          <span className={`shrink-0 font-semibold ${toneClass(delta.tone) || "text-slate-400"}`}>
            {delta.text}
          </span>
        )}
      </div>
    </div>
  );
}

function PaneHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mb-3">
      <h2 className="text-lg font-semibold tracking-tight text-white">{title}</h2>
      {description && <p className="mt-1 text-[12.5px] text-slate-400">{description}</p>}
    </header>
  );
}

function EmptyGlass({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-[190px] flex-col items-center justify-center text-center text-[13.5px] text-slate-400 [perspective:600px]">
      <span className={`${styles.sheet} relative mb-4 block h-20 w-16 rounded-[10px]`} aria-hidden>
        <span className="absolute top-[22px] right-3 left-3 h-0.5 rounded bg-white/25" />
        <span className="absolute top-8 right-6 left-3 h-0.5 rounded bg-white/25" />
      </span>
      {children}
      {action}
    </div>
  );
}

/** A percentage as a glowing ring with the number in the middle. */
function Gauge({
  percent,
  color,
  label,
}: {
  percent: number | null;
  color: string;
  label: string;
}) {
  const r = 16;
  const circumference = 2 * Math.PI * r;
  const shown = percent === null ? 0 : Math.max(0, Math.min(100, percent));
  return (
    <div className={`${styles.tile} rounded-[18px] p-4 text-center`}>
      <svg
        viewBox="0 0 42 42"
        className={`${styles.gaugeGlow} mx-auto h-24 w-24`}
        role="img"
        aria-label={`${label}: ${percent === null ? "ma'lumot yo'q" : formatPercent(shown)}`}
      >
        <circle cx="21" cy="21" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="4" />
        {shown > 0 && (
          <circle
            cx="21"
            cy="21"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={`${(shown / 100) * circumference} ${circumference}`}
            transform="rotate(-90 21 21)"
          />
        )}
        <text x="21" y="24" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">
          {percent === null ? "—" : formatPercent(shown)}
        </text>
      </svg>
      <p className="mt-1.5 text-[12.5px] text-slate-400">{label}</p>
    </div>
  );
}

/** Users by plan as one stacked bar, with the counts written underneath. */
function PlanBar({ rows }: { rows: Array<{ plan: string; count: number }> }) {
  const byPlan = new Map(rows.map((r) => [r.plan, r.count]));
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  return (
    <div className="mt-5">
      <div
        className={`${styles.planBar} flex h-3.5 overflow-hidden rounded-[10px] bg-white/5`}
        role="img"
        aria-label={PLANS.map(({ plan, label }) => `${label}: ${byPlan.get(plan) ?? 0}`).join(", ")}
      >
        {total > 0 &&
          PLANS.map(({ plan, color }) => {
            const count = byPlan.get(plan) ?? 0;
            return count > 0 ? (
              <span
                key={plan}
                className="block h-full"
                style={{ width: `${(count / total) * 100}%`, background: color }}
              />
            ) : null;
          })}
      </div>
      <ul className="mt-3 flex justify-between gap-2 text-[13px]">
        {PLANS.map(({ plan, label, color, text }) => (
          <li key={plan} className={`flex items-center gap-1.5 ${text}`}>
            <i className="h-1.5 w-1.5 rounded-full" style={{ background: color }} aria-hidden />
            {label}
            <b className="text-white tabular-nums">{formatInt(byPlan.get(plan) ?? 0)}</b>
            <span className={`${styles.mono} text-[11px] text-[#5f6685]`}>
              {total > 0 ? formatPercent(((byPlan.get(plan) ?? 0) / total) * 100) : "0%"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function SuperAdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Checked here too: a layout's check does not run on every client-side navigation.
  if (!(await getAdminActor("SUPER_ADMIN"))) {
    redirect("/dashboard?error=access_denied");
  }

  const range = parseDateRange(await searchParams);
  const { kpis, series, breakdowns, recentSignups, recentPayments } = await getDashboardData(range);
  const dayCount = Math.max(1, range.days.length);
  const periodLabel = range.preset === "today" ? "BUGUN" : `${dayCount} KUN`;
  const providers =
    breakdowns.ok && breakdowns.data.revenueByProvider.length > 0
      ? breakdowns.data.revenueByProvider.map((p) => PROVIDER_LABELS[p.provider] ?? p.provider)
      : [];

  return (
    <AdminShell active="/super-admin" variant="glass">
      <div className="flex flex-col gap-7 [perspective:2200px]">
        <header className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className={`${styles.eyebrow} ${styles.mono}`}>
              01 <i aria-hidden /> Umumiy ko&apos;rinish
            </p>
            <h1 className={`${styles.title} mt-3 text-4xl text-white sm:text-[46px]`}>
              Boshqaruv <span className={styles.gold}>paneli.</span>
            </h1>
            <p className="mt-3.5 text-sm text-slate-400">
              {range.from === range.to
                ? formatDay(range.from)
                : `${formatDay(range.from)} — ${formatDay(range.to)}`}{" "}
              · Toshkent vaqti · barcha raqamlar bazadan
              <span className={`${styles.live} ml-3`}>Jonli</span>
            </p>
          </div>
          <RangeFilter range={range} basePath="/super-admin" variant="glass" />
        </header>

        {kpis.ok ? (
          <>
            {/* 1. Hero slab */}
            <section
              aria-label="Asosiy ko'rsatkichlar"
              className={`${styles.glass} ${styles.hero} ${styles.rise} grid grid-cols-1 lg:grid-cols-[1.25fr_1fr]`}
            >
              {(() => {
                const revenue = longDelta(kpis.data.revenueUzs);
                return (
                  <div
                    className={`${styles.split} relative min-w-0 border-b px-6 py-7 sm:px-8 lg:border-r lg:border-b-0`}
                  >
                    <p className={`${styles.mono} text-xs tracking-[0.2em] text-slate-400`}>
                      TUSHUM · {periodLabel}
                    </p>
                    <p
                      className={`${styles.bigGold} mt-3.5 text-[46px] whitespace-nowrap sm:text-[64px]`}
                    >
                      {formatInt(kpis.data.revenueUzs.current)}
                      <span className="ml-1.5 text-xl sm:text-2xl">so&apos;m</span>
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2.5 text-[13px] text-slate-400">
                      <span
                        className={`${styles.chip} ${revenue.tone === "up" ? styles.chipGood : revenue.tone === "down" ? styles.chipWarn : ""} text-xs`}
                      >
                        {revenue.text}
                      </span>
                      <span>
                        {formatInt(kpis.data.paidPayments.current)} ta to&apos;lov
                        {providers.length > 0 && ` · ${providers.join(", ")}`}
                      </span>
                    </div>
                    {series.ok && (
                      <Sparkline
                        values={runningTotal(series.data.revenueUzs.map((p) => p.value))}
                      />
                    )}
                  </div>
                );
              })()}
              <div className="grid grid-cols-3">
                {(() => {
                  const payments = shortDelta(kpis.data.paidPayments);
                  const signups = shortDelta(kpis.data.newUsers);
                  return (
                    <>
                      <HeroStat
                        value={formatInt(kpis.data.paidPayments.current)}
                        label="to'lovlar soni"
                        note={payments.text}
                        tone={payments.tone}
                      />
                      <HeroStat
                        value={formatInt(kpis.data.newUsers.current)}
                        label="yangi a'zo"
                        note={signups.text}
                        tone={signups.tone}
                      />
                      <HeroStat
                        value={formatInt(kpis.data.totalUsers)}
                        label="jami a'zo"
                        note={`${formatInt(kpis.data.paidPlanUsers)} tasi pullik`}
                      />
                    </>
                  );
                })()}
              </div>
            </section>

            {/* 2. Cards */}
            <section
              aria-label="Faollik ko'rsatkichlari"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5"
            >
              {(() => {
                const { aiRequests, aiSuccessful, aiCostUsd, documents, activeUsers, totalUsers } =
                  kpis.data;
                const success = aiRequests.current > 0 ? aiSuccessful / aiRequests.current : 0;
                const perRequest =
                  aiRequests.current > 0 ? aiCostUsd.current / aiRequests.current : 0;
                const perDay = documents.current / dayCount;
                return (
                  <>
                    <OrbCard
                      index="02"
                      topic="AI"
                      delay={styles.d1}
                      icon={<Sparkles className="h-6 w-6" strokeWidth={1.8} />}
                      label="AI so'rovlari"
                      value={formatInt(aiRequests.current)}
                      meter={success}
                      caption={
                        aiRequests.current > 0
                          ? `${formatPercent(success * 100)} muvaffaqiyatli`
                          : "bu davrda so'rov yo'q"
                      }
                      delta={shortDelta(aiRequests)}
                    />
                    <OrbCard
                      index="03"
                      topic="Xarajat"
                      gold
                      delay={styles.d2}
                      icon={<CircleDollarSign className="h-6 w-6" strokeWidth={1.8} />}
                      label="AI xarajati (taxminiy)"
                      value={formatUsd(aiCostUsd.current)}
                      meter={versusPrevious(aiCostUsd)}
                      caption={
                        aiRequests.current > 0
                          ? `1 so'rov ≈ $${perRequest.toFixed(4)}`
                          : "so'rov tokenlari bo'yicha"
                      }
                      delta={shortDelta(aiCostUsd, false)}
                    />
                    <OrbCard
                      index="04"
                      topic="Hujjatlar"
                      delay={styles.d3}
                      icon={<FileText className="h-6 w-6" strokeWidth={1.8} />}
                      label="Yaratilgan hujjatlar"
                      value={formatInt(documents.current)}
                      meter={versusPrevious(documents)}
                      caption={`kuniga ~${perDay.toFixed(perDay > 0 && perDay < 10 ? 1 : 0).replace(".", ",")} ta`}
                      delta={shortDelta(documents)}
                    />
                    <OrbCard
                      index="05"
                      topic="Faollik"
                      gold
                      delay={styles.d4}
                      icon={<Activity className="h-6 w-6" strokeWidth={1.8} />}
                      label="Faol foydalanuvchilar"
                      value={formatInt(activeUsers)}
                      meter={totalUsers > 0 ? activeUsers / totalUsers : 0}
                      caption={
                        totalUsers > 0
                          ? `jami a'zolarning ${formatPercent((activeUsers / totalUsers) * 100)}`
                          : "hali a'zo yo'q"
                      }
                    />
                  </>
                );
              })()}
            </section>
          </>
        ) : (
          <SectionError what="Asosiy ko'rsatkichlar" />
        )}

        {/* 3. Chart stage + quality and plans */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
          <section className={`${styles.glass} ${styles.rise} ${styles.d2} p-5 sm:p-6`}>
            <PaneHeader title="Faollik dinamikasi" description="Kunlar bo'yicha · tanlangan davr" />
            {series.ok ? (
              <div className={styles.stage}>
                <ActivityChart
                  series={[
                    {
                      key: "ai",
                      label: "AI so'rovlari",
                      unit: "ta so'rov",
                      format: "int",
                      points: series.data.aiRequests,
                    },
                    {
                      key: "users",
                      label: "Yangi a'zolar",
                      unit: "ta a'zo",
                      format: "int",
                      points: series.data.newUsers,
                    },
                    {
                      key: "revenue",
                      label: "Tushum",
                      format: "uzs",
                      points: series.data.revenueUzs,
                    },
                    {
                      key: "cost",
                      label: "AI xarajati",
                      format: "usd",
                      points: series.data.aiCostUsd,
                    },
                  ]}
                />
              </div>
            ) : (
              <SectionError what="Grafik" />
            )}
          </section>

          <section className={`${styles.glass} ${styles.rise} ${styles.d3} p-5 sm:p-6`}>
            <PaneHeader title="Sifat va tariflar" description="AI shu davrda · tariflar hozir" />
            {kpis.ok && (
              <div className="mt-4 grid grid-cols-2 gap-3.5">
                <Gauge
                  percent={
                    kpis.data.aiRequests.current > 0
                      ? (kpis.data.aiSuccessful / kpis.data.aiRequests.current) * 100
                      : null
                  }
                  color="#4f8cff"
                  label="AI muvaffaqiyati"
                />
                <Gauge
                  percent={
                    kpis.data.totalUsers > 0
                      ? (kpis.data.paidPlanUsers / kpis.data.totalUsers) * 100
                      : null
                  }
                  color="#e9b85c"
                  label="Pullik a'zolar"
                />
              </div>
            )}
            {breakdowns.ok ? (
              <PlanBar rows={breakdowns.data.usersByPlan} />
            ) : (
              <SectionError what="Tariflar" />
            )}
          </section>
        </div>

        {/* 4. Lists */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          <section className={`${styles.glass} ${styles.rise} p-5 sm:p-6`}>
            <PaneHeader title="Top AI funksiyalari" description="So'rovlar soni bo'yicha reyting" />
            {!breakdowns.ok ? (
              <SectionError what="AI funksiyalari" />
            ) : breakdowns.data.aiByFeature.length === 0 ? (
              <EmptyGlass>Bu davrda AI so&apos;rovi bo&apos;lmadi</EmptyGlass>
            ) : (
              (() => {
                const rows = breakdowns.data.aiByFeature.slice(0, 5);
                const top = Math.max(...rows.map((f) => f.requests), 1);
                return (
                  <ol className="space-y-2.5">
                    {rows.map((f, i) => (
                      <li
                        key={f.feature}
                        title={`${formatUsd(f.costUsd)} xarajat`}
                        className={`${styles.tile} flex items-center gap-3.5 rounded-2xl px-3.5 py-3`}
                      >
                        <span
                          className={`${styles.rankNum} ${i === 0 ? styles.rankFirst : ""} flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] text-[13px] font-bold`}
                        >
                          {i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13.5px] font-semibold text-white">
                            {getFeatureLabel(f.feature)}
                          </p>
                          <div className={`${styles.meter} mt-2 h-1 overflow-hidden rounded-full`}>
                            <div
                              className={`${i === 0 ? styles.meterGold : styles.meterBlue} h-full rounded-full`}
                              style={{ width: `${Math.max(3, (f.requests / top) * 100)}%` }}
                            />
                          </div>
                        </div>
                        <span className="shrink-0 text-base font-bold text-white tabular-nums">
                          {formatInt(f.requests)}
                        </span>
                      </li>
                    ))}
                  </ol>
                );
              })()
            )}
          </section>

          <section className={`${styles.glass} ${styles.rise} ${styles.d1} p-5 sm:p-6`}>
            <PaneHeader title="Yangi a'zolar" description="Eng oxirgi ro'yxatdan o'tganlar" />
            {!recentSignups.ok ? (
              <SectionError what="Yangi foydalanuvchilar" />
            ) : recentSignups.data.length === 0 ? (
              <EmptyGlass>Hali foydalanuvchi yo&apos;q</EmptyGlass>
            ) : (
              <ul className="space-y-2.5">
                {recentSignups.data.slice(0, 5).map((u) => (
                  <li
                    key={u.id}
                    className={`${styles.tile} flex items-center gap-3 rounded-2xl px-3.5 py-2.5`}
                    title={u.email ?? undefined}
                  >
                    <Avatar name={u.name} gold={u.plan !== "FREE"} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-white">{u.name}</p>
                      <p className="truncate text-[11.5px] text-[#5f6685]">
                        {formatDateTime(u.createdAt)}
                      </p>
                    </div>
                    <PlanTag plan={u.plan} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            className={`${styles.glass} ${styles.rise} ${styles.d2} p-5 sm:p-6 md:col-span-2 xl:col-span-1`}
          >
            <PaneHeader
              title="Oxirgi to'lovlar"
              description={
                providers.length > 0 ? `${providers.join(", ")} orqali` : "Tanlangan davr"
              }
            />
            {!recentPayments.ok ? (
              <SectionError what="To'lovlar" />
            ) : recentPayments.data.length === 0 ? (
              <EmptyGlass
                action={
                  <Link
                    href="/super-admin/finance"
                    className={`${styles.cream} mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold`}
                  >
                    Moliya bo&apos;limi →
                  </Link>
                }
              >
                Hali to&apos;lov yo&apos;q
              </EmptyGlass>
            ) : (
              <>
                <ul className="space-y-2.5">
                  {recentPayments.data.slice(0, 4).map((t) => (
                    <li
                      key={t.id}
                      className={`${styles.tile} flex items-center gap-3 rounded-2xl px-3.5 py-2.5`}
                    >
                      <Avatar name={t.userName} gold={t.itemType === "SUBSCRIPTION"} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-white">
                          {t.userName}
                        </p>
                        <p className="truncate text-[11.5px] text-[#5f6685]">
                          {ITEM_LABELS[t.itemType ?? ""] ?? t.itemType ?? "—"} ·{" "}
                          {formatDateTime(t.createdAt)}
                        </p>
                      </div>
                      <p className="shrink-0 text-right text-sm font-bold text-[#f4d08a] tabular-nums">
                        {formatUzs(t.amountUzs)}
                      </p>
                    </li>
                  ))}
                </ul>
                {kpis.ok && (
                  <div
                    className={`${styles.sum} mt-3 flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-[13px] text-slate-300`}
                  >
                    <span>Jami, tanlangan davrda</span>
                    <b className="text-lg text-[#f4d08a] tabular-nums">
                      {formatUzs(kpis.data.revenueUzs.current)}
                    </b>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
