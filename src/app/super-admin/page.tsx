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

/** Fixed order and colors for the plan ring, whatever the counts. */
const PLANS = [
  { plan: "FREE", label: "Bepul", color: "#4f8cff" },
  { plan: "PRO", label: "Pro", color: "#e9b85c" },
  { plan: "PREMIUM", label: "Premium", color: "#7dd3fc" },
] as const;

/** Period-over-period change as a short chip: the words carry the meaning, color only helps. */
function deltaChip(value: Comparison, higherIsBetter = true): { text: string; tone: string } {
  const delta = computeDelta(value.current, value.previous);
  if (delta.kind === "none") return { text: "oldingi davrda ham 0", tone: "" };
  if (delta.kind === "new") return { text: "oldingi davrda 0 edi", tone: styles.chipGood };
  if (delta.direction === "flat") return { text: "o'zgarishsiz", tone: "" };
  const up = delta.direction === "up";
  const rounded = formatPercent(Math.abs(delta.percent));
  return {
    text: `${up ? "+" : "−"}${rounded} oldingi davrga`,
    tone: up === higherIsBetter ? styles.chipGood : styles.chipWarn,
  };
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
      className={`${styles.tag} ${styles.mono} ${tone} inline-block rounded-full px-2 py-0.5 text-[10.5px]`}
    >
      {label}
    </span>
  );
}

function Figure({
  value,
  unit,
  label,
  chip,
  chipTone = "",
}: {
  value: string;
  unit?: string;
  label: string;
  chip: string;
  chipTone?: string;
}) {
  return (
    <div className="min-w-0 px-1 sm:px-6 sm:first:pl-1 lg:border-l lg:border-white/[0.06] lg:first:border-l-0">
      <p className={`${styles.figValue} text-[28px] whitespace-nowrap sm:text-4xl xl:text-[44px]`}>
        {value}
        {unit && <span className="ml-1 text-sm font-semibold sm:text-lg xl:text-xl">{unit}</span>}
      </p>
      <p className="mt-2.5 text-[13px] text-slate-400">{label}</p>
      <span className={`${styles.chip} ${chipTone} mt-1.5 text-xs`}>{chip}</span>
    </div>
  );
}

function GlassCard({
  index,
  topic,
  tint,
  icon,
  label,
  value,
  meta,
  delay,
}: {
  index: string;
  topic: string;
  tint: string;
  icon: ReactNode;
  label: string;
  value: string;
  meta: ReactNode;
  delay: string;
}) {
  return (
    <div className={`${styles.glass} ${styles.card} ${styles.rise} ${tint} ${delay} p-5 sm:p-6`}>
      <p className={`${styles.cardNum} ${styles.mono} flex items-center gap-2.5`}>
        {index} <i aria-hidden /> {topic}
      </p>
      <span
        className={`${styles.orb} mt-4 mb-4 flex h-11 w-11 items-center justify-center rounded-full text-white`}
        aria-hidden
      >
        {icon}
      </span>
      <p className="text-[13.5px] text-slate-400">{label}</p>
      <p className="mt-1 text-[34px] leading-tight font-bold tracking-tight text-white tabular-nums">
        {value}
      </p>
      <p className="mt-2 text-xs text-[#5f6685]">{meta}</p>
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

/** Users by plan as a glowing ring, with the counts and shares written beside it. */
function PlanRing({ rows }: { rows: Array<{ plan: string; count: number }> }) {
  const byPlan = new Map(rows.map((r) => [r.plan, r.count]));
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const r = 15.9;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div>
      <div className="my-2 flex justify-center">
        <svg
          viewBox="0 0 42 42"
          className={`${styles.ringGlow} h-44 w-44`}
          role="img"
          aria-label="Tariflar ulushi"
        >
          <circle
            cx="21"
            cy="21"
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="3.2"
          />
          {total > 0 &&
            PLANS.map(({ plan, color }) => {
              const count = byPlan.get(plan) ?? 0;
              if (count === 0) return null;
              const length = (count / total) * circumference;
              // A small gap between segments; skipped when one plan holds everything.
              const gap = count === total ? 0 : 0.8;
              const segment = (
                <circle
                  key={plan}
                  cx="21"
                  cy="21"
                  r={r}
                  fill="none"
                  stroke={color}
                  strokeWidth="3.2"
                  strokeDasharray={`${Math.max(0.01, length - gap)} ${circumference}`}
                  strokeDashoffset={-offset}
                  transform="rotate(-90 21 21)"
                />
              );
              offset += length;
              return segment;
            })}
          <text x="21" y="21.8" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff">
            {formatInt(total)}
          </text>
          <text
            x="21"
            y="26.6"
            textAnchor="middle"
            fontSize="2.3"
            fill="#8d93ad"
            letterSpacing="0.3"
          >
            FOYDALANUVCHI
          </text>
        </svg>
      </div>
      <ul className="mt-2 space-y-2.5">
        {PLANS.map(({ plan, label, color }) => {
          const count = byPlan.get(plan) ?? 0;
          return (
            <li
              key={plan}
              className={`${styles.legendRow} flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] text-slate-300`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden />
              {label}
              <span className="ml-auto font-semibold text-white tabular-nums">
                {formatInt(count)}
              </span>
              <span className={`${styles.mono} w-12 text-right text-[11px] text-[#5f6685]`}>
                {total > 0 ? formatPercent((count / total) * 100) : "0%"}
              </span>
            </li>
          );
        })}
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
  const rangeLabel =
    range.from === range.to
      ? formatDay(range.from)
      : `${formatDay(range.from)} — ${formatDay(range.to)}`;

  return (
    <AdminShell active="/super-admin" variant="glass">
      <div className="flex flex-col gap-7 [perspective:2000px]">
        <header className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className={`${styles.eyebrow} ${styles.mono}`}>
              01 <i aria-hidden /> Umumiy ko&apos;rinish
            </p>
            <h1 className={`${styles.title} mt-3 text-4xl text-white sm:text-[46px]`}>
              Boshqaruv <span className={styles.gold}>paneli.</span>
            </h1>
            <p className="mt-3.5 text-sm text-slate-400">
              {rangeLabel} · Toshkent vaqti · barcha raqamlar bazadan
              <span className={`${styles.live} ml-3`}>Jonli</span>
            </p>
          </div>
          <RangeFilter range={range} basePath="/super-admin" variant="glass" />
        </header>

        {kpis.ok ? (
          <>
            <section
              aria-label="Asosiy ko'rsatkichlar"
              className={`${styles.figs} ${styles.rise} grid grid-cols-2 gap-y-6 py-6 lg:grid-cols-4`}
            >
              {(() => {
                const revenue = deltaChip(kpis.data.revenueUzs);
                const payments = deltaChip(kpis.data.paidPayments);
                const signups = deltaChip(kpis.data.newUsers);
                return (
                  <>
                    <Figure
                      value={formatInt(kpis.data.revenueUzs.current)}
                      unit="so'm"
                      label="tushum, tanlangan davr"
                      chip={revenue.text}
                      chipTone={revenue.tone}
                    />
                    <Figure
                      value={formatInt(kpis.data.paidPayments.current)}
                      label="to'lovlar soni"
                      chip={payments.text}
                      chipTone={payments.tone}
                    />
                    <Figure
                      value={formatInt(kpis.data.newUsers.current)}
                      label="yangi foydalanuvchi"
                      chip={signups.text}
                      chipTone={signups.tone}
                    />
                    <Figure
                      value={formatInt(kpis.data.totalUsers)}
                      label="jami foydalanuvchi"
                      chip={`${formatInt(kpis.data.paidPlanUsers)} tasi PRO / PREMIUM`}
                    />
                  </>
                );
              })()}
            </section>

            <section
              aria-label="Faollik ko'rsatkichlari"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5"
            >
              {(() => {
                const ai = deltaChip(kpis.data.aiRequests);
                const cost = deltaChip(kpis.data.aiCostUsd, false);
                const docs = deltaChip(kpis.data.documents);
                return (
                  <>
                    <GlassCard
                      index="02"
                      topic="AI"
                      tint={styles.tBlue}
                      delay={styles.d1}
                      icon={<Sparkles className="h-[19px] w-[19px]" strokeWidth={1.8} />}
                      label="AI so'rovlari"
                      value={formatInt(kpis.data.aiRequests.current)}
                      meta={
                        <>
                          <span className={ai.tone}>{ai.text}</span>
                          {kpis.data.aiRequests.current > 0 &&
                            ` · ${formatPercent((kpis.data.aiSuccessful / kpis.data.aiRequests.current) * 100)} muvaffaqiyatli`}
                        </>
                      }
                    />
                    <GlassCard
                      index="03"
                      topic="Xarajat"
                      tint={styles.tGold}
                      delay={styles.d2}
                      icon={<CircleDollarSign className="h-[19px] w-[19px]" strokeWidth={1.8} />}
                      label="AI xarajati (taxminiy)"
                      value={formatUsd(kpis.data.aiCostUsd.current)}
                      meta={
                        <>
                          <span className={cost.tone}>{cost.text}</span> · so&apos;rov tokenlari
                          bo&apos;yicha
                        </>
                      }
                    />
                    <GlassCard
                      index="04"
                      topic="Hujjatlar"
                      tint={styles.tSky}
                      delay={styles.d3}
                      icon={<FileText className="h-[19px] w-[19px]" strokeWidth={1.8} />}
                      label="Yaratilgan hujjatlar"
                      value={formatInt(kpis.data.documents.current)}
                      meta={<span className={docs.tone}>{docs.text}</span>}
                    />
                    <GlassCard
                      index="05"
                      topic="Faollik"
                      tint={styles.tAmber}
                      delay={styles.d4}
                      icon={<Activity className="h-[19px] w-[19px]" strokeWidth={1.8} />}
                      label="Faol foydalanuvchilar"
                      value={formatInt(kpis.data.activeUsers)}
                      meta="oxirgi tashrifi shu davrda"
                    />
                  </>
                );
              })()}
            </section>
          </>
        ) : (
          <SectionError what="Asosiy ko'rsatkichlar" />
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className={`${styles.stack} ${styles.rise} ${styles.d2} flex`}>
            <div className={`${styles.ghost} ${styles.ghost2} hidden lg:block`} aria-hidden />
            <div className={`${styles.ghost} hidden lg:block`} aria-hidden />
            <section className={`${styles.glass} ${styles.floating} flex-1 p-5 sm:p-6`}>
              <PaneHeader
                title="Faollik dinamikasi"
                description="Kunlar bo'yicha · tanlangan davr"
              />
              {series.ok ? (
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
              ) : (
                <SectionError what="Grafik" />
              )}
            </section>
          </div>

          <section className={`${styles.glass} ${styles.rise} ${styles.d3} p-5 sm:p-6`}>
            <PaneHeader
              title="Tariflar bo'yicha"
              description={
                kpis.ok
                  ? `Hozirgi holat · ${formatInt(kpis.data.totalUsers)} foydalanuvchi`
                  : "Hozirgi holat"
              }
            />
            {breakdowns.ok ? (
              <PlanRing rows={breakdowns.data.usersByPlan} />
            ) : (
              <SectionError what="Tariflar" />
            )}
          </section>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          <section className={`${styles.glass} ${styles.rise} p-5 sm:p-6`}>
            <PaneHeader title="AI funksiyalari" description="So'rovlar soni, tanlangan davr" />
            {!breakdowns.ok ? (
              <SectionError what="AI funksiyalari" />
            ) : breakdowns.data.aiByFeature.length === 0 ? (
              <EmptyGlass>Bu davrda AI so&apos;rovi bo&apos;lmadi</EmptyGlass>
            ) : (
              (() => {
                const rows = breakdowns.data.aiByFeature.slice(0, 6);
                const top = Math.max(...rows.map((f) => f.requests), 1);
                return (
                  <ul className="mt-2 space-y-4">
                    {rows.map((f) => (
                      <li key={f.feature} title={`${formatUsd(f.costUsd)} xarajat`}>
                        <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                          <span className="truncate text-slate-300">
                            {getFeatureLabel(f.feature)}
                          </span>
                          <span className="shrink-0 font-semibold text-white tabular-nums">
                            {formatInt(f.requests)}
                          </span>
                        </div>
                        <div className={`${styles.track} mt-2 h-1.5 overflow-hidden rounded-full`}>
                          <div
                            className={`${styles.fill} h-full rounded-full`}
                            style={{ width: `${Math.max(3, (f.requests / top) * 100)}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                );
              })()
            )}
          </section>

          <section className={`${styles.glass} ${styles.rise} ${styles.d1} p-5 sm:p-6`}>
            <PaneHeader title="Oxirgi ro'yxatdan o'tganlar" description="Eng yangi a'zolar" />
            {!recentSignups.ok ? (
              <SectionError what="Yangi foydalanuvchilar" />
            ) : recentSignups.data.length === 0 ? (
              <EmptyGlass>Hali foydalanuvchi yo&apos;q</EmptyGlass>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {recentSignups.data.slice(0, 5).map((u) => (
                  <li key={u.id} className="flex items-center gap-3 py-2.5">
                    <span
                      className={`${styles.avatar} flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12.5px] font-semibold text-white`}
                      aria-hidden
                    >
                      {initials(u.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{u.name}</p>
                      <p className="truncate text-xs text-[#5f6685]">{u.email ?? "email yo'q"}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <PlanTag plan={u.plan} />
                      <p className="mt-1 text-[11.5px] text-[#5f6685]">
                        {formatDateTime(u.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            className={`${styles.glass} ${styles.rise} ${styles.d2} p-5 sm:p-6 md:col-span-2 xl:col-span-1`}
          >
            <PaneHeader title="Oxirgi to'lovlar" description="Tanlangan davr" />
            {breakdowns.ok && breakdowns.data.revenueByProvider.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {breakdowns.data.revenueByProvider.map((p) => (
                  <span key={p.provider} className={`${styles.chip} text-xs`}>
                    {PROVIDER_LABELS[p.provider] ?? p.provider} · {formatUzs(p.totalUzs)} ·{" "}
                    {formatInt(p.count)} ta
                  </span>
                ))}
              </div>
            )}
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
              <ul className="divide-y divide-white/[0.06]">
                {recentPayments.data.slice(0, 5).map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2.5">
                    <span
                      className={`${styles.avatar} flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12.5px] font-semibold text-white`}
                      aria-hidden
                    >
                      {initials(t.userName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{t.userName}</p>
                      <p className="truncate text-xs text-[#5f6685]">
                        {PROVIDER_LABELS[t.provider] ?? t.provider} ·{" "}
                        {ITEM_LABELS[t.itemType ?? ""] ?? t.itemType ?? "—"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold text-[#f4d08a] tabular-nums">
                        {formatUzs(t.amountUzs)}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[#5f6685]">
                        {formatDateTime(t.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
