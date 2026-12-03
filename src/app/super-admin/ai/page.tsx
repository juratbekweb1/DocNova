import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminActor } from "@/lib/admin/authz";
import { parseDateRange } from "@/lib/admin/date-range";
import { AI_COST_FORMULA, getAiData, type UsageBucket } from "@/lib/admin/queries/ai";
import { AdminShell } from "@/components/admin/control-center/admin-shell";
import { RangeFilter } from "@/components/admin/control-center/range-filter";
import { EmptyState, KpiCard, Panel, SectionError } from "@/components/admin/control-center/panel";
import { DailyChart } from "@/components/admin/control-center/daily-chart";
import { BarList } from "@/components/admin/control-center/breakdowns";
import {
  formatCompact,
  formatDay,
  formatInt,
  formatPercent,
  formatUsd,
  formatUsdFine,
} from "@/components/admin/control-center/format";

export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<string, string> = {
  FAILED: "Xato",
  RATE_LIMITED: "Tezlik cheklovi",
  QUOTA_EXCEEDED: "Limit tugagan",
  REFUNDED: "Qaytarilgan",
};

const successRate = (b: { requests: number; success: number }) =>
  b.requests > 0 ? formatPercent((b.success / b.requests) * 100) : "—";

const ms = (value: number | null) =>
  value === null
    ? "—"
    : value >= 1000
      ? `${(value / 1000).toFixed(1)} s`
      : `${Math.round(value)} ms`;

function UsageTable({ rows, keyLabel }: { rows: UsageBucket[]; keyLabel: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="text-xs text-slate-500">
          <tr>
            <th scope="col" className="py-2 pr-4 font-medium">
              {keyLabel}
            </th>
            <th scope="col" className="py-2 pr-4 text-right font-medium">
              So&apos;rovlar
            </th>
            <th scope="col" className="py-2 pr-4 text-right font-medium">
              Muvaffaqiyat
            </th>
            <th scope="col" className="py-2 pr-4 text-right font-medium">
              Tokenlar (in / out)
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Xarajat
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="max-w-[220px] truncate py-2 pr-4 text-slate-200">{r.key}</td>
              <td className="py-2 pr-4 text-right text-slate-300 tabular-nums">
                {formatInt(r.requests)}
              </td>
              <td className="py-2 pr-4 text-right text-slate-300 tabular-nums">{successRate(r)}</td>
              <td className="py-2 pr-4 text-right text-slate-400 tabular-nums">
                {formatCompact(r.inputTokens)} / {formatCompact(r.outputTokens)}
              </td>
              <td className="py-2 text-right text-slate-100 tabular-nums">
                {formatUsdFine(r.costUsd)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function SuperAdminAiPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await getAdminActor("SUPER_ADMIN"))) {
    redirect("/dashboard?error=access_denied");
  }

  const range = parseDateRange(await searchParams);
  const { overview, breakdowns, series, budget } = await getAiData(range);

  const rangeLabel =
    range.from === range.to
      ? formatDay(range.from)
      : `${formatDay(range.from)} — ${formatDay(range.to)}`;

  return (
    <AdminShell active="/super-admin/ai">
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-cyan-300/80 uppercase">
              AI Intelligence
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">
              Gemini: foydalanish, ishonchlilik va xarajat
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {rangeLabel} · Toshkent vaqti · AIUsage yozuvlaridan
            </p>
          </div>
          <RangeFilter range={range} basePath="/super-admin/ai" />
        </header>

        <p className="rounded-xl border border-amber-400/20 bg-amber-500/5 px-4 py-3 text-xs leading-relaxed text-amber-100/80">
          Xarajat taxminiy: har bir so&apos;rov modeldan qat&apos;i nazar bir xil narxda yoziladi ($
          {AI_COST_FORMULA.inputPerMillionUsd} / 1M input, ${AI_COST_FORMULA.outputPerMillionUsd} /
          1M output token). Tokenlar soni so&apos;rovlarning o&apos;zidan olinadi. Haqiqiy hisobni
          Google Cloud billingda tekshiring.
        </p>

        {overview.ok ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="AI so'rovlari"
              value={formatInt(overview.data.requests.current)}
              comparison={overview.data.requests}
            />
            <KpiCard
              label="Muvaffaqiyat darajasi"
              value={successRate({
                requests: overview.data.requests.current,
                success: overview.data.success,
              })}
              note={`${formatInt(overview.data.requests.current - overview.data.success)} ta muvaffaqiyatsiz`}
            />
            <KpiCard
              label="Taxminiy xarajat"
              value={formatUsd(overview.data.costUsd.current)}
              comparison={overview.data.costUsd}
              higherIsBetter={false}
            />
            <KpiCard
              label="Javob vaqti (p50 / p95)"
              value={`${ms(overview.data.latency.p50)} / ${ms(overview.data.latency.p95)}`}
              note="faqat muvaffaqiyatli so'rovlar"
            />
            <KpiCard label="Input tokenlar" value={formatCompact(overview.data.inputTokens)} />
            <KpiCard label="Output tokenlar" value={formatCompact(overview.data.outputTokens)} />
            <KpiCard
              label="1 muvaffaqiyatli so'rov narxi"
              value={formatUsdFine(overview.data.costPerSuccessUsd)}
            />
            {budget.ok ? (
              <KpiCard
                label="Bugungi xarajat / kunlik byudjet"
                value={`${formatUsd(budget.data.todayCostUsd)} / ${formatUsd(budget.data.dailyBudgetUsd)}`}
                note={`favqulodda chegara ${formatUsd(budget.data.emergencyBudgetUsd)} · server vaqti bo'yicha kun`}
              />
            ) : (
              <SectionError what="Byudjet" />
            )}
          </div>
        ) : (
          <SectionError what="AI ko'rsatkichlari" />
        )}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel title="So'rovlar, kunlar bo'yicha">
            {series.ok ? (
              <DailyChart label="So'rovlar" points={series.data.requests} format="int" />
            ) : (
              <SectionError what="So'rovlar grafigi" />
            )}
          </Panel>
          <Panel title="Taxminiy xarajat, kunlar bo'yicha">
            {series.ok ? (
              <DailyChart label="Xarajat" points={series.data.costUsd} format="usd" />
            ) : (
              <SectionError what="Xarajat grafigi" />
            )}
          </Panel>
        </div>

        <Panel
          title="Modellar"
          description="So'rovda yozilgan model nomi bo'yicha; p95 — muvaffaqiyatli so'rovlar"
        >
          {!breakdowns.ok ? (
            <SectionError what="Modellar" />
          ) : breakdowns.data.byModel.length === 0 ? (
            <EmptyState>Bu davrda AI so&apos;rovi yo&apos;q.</EmptyState>
          ) : (
            <>
              <UsageTable rows={breakdowns.data.byModel} keyLabel="Model" />
              <p className="mt-3 text-xs text-slate-500">
                p95 javob vaqti:{" "}
                {breakdowns.data.byModel.map((m) => `${m.key} ${ms(m.p95Ms)}`).join(" · ")}
              </p>
            </>
          )}
        </Panel>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <Panel title="Funksiyalar" description="Xarajat bo'yicha" className="xl:col-span-2">
            {!breakdowns.ok ? (
              <SectionError what="Funksiyalar" />
            ) : breakdowns.data.byFeature.length === 0 ? (
              <EmptyState>Ma&apos;lumot yo&apos;q.</EmptyState>
            ) : (
              <UsageTable rows={breakdowns.data.byFeature} keyLabel="Funksiya" />
            )}
          </Panel>
          <Panel title="Tariflar" description="So'rov paytidagi tarif, xarajat bo'yicha">
            {!breakdowns.ok ? (
              <SectionError what="Tariflar" />
            ) : breakdowns.data.byPlan.length === 0 ? (
              <EmptyState>Ma&apos;lumot yo&apos;q.</EmptyState>
            ) : (
              <BarList
                items={breakdowns.data.byPlan.map((p) => ({
                  key: p.key,
                  label: p.key,
                  value: p.costUsd,
                  display: formatUsdFine(p.costUsd),
                  detail: `${formatInt(p.requests)} ta so'rov`,
                }))}
              />
            )}
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <Panel title="Muvaffaqiyatsiz so'rovlar" description="Holat bo'yicha">
            {!overview.ok ? (
              <SectionError what="Holatlar" />
            ) : overview.data.statusCounts.length === 0 ? (
              <EmptyState>Muvaffaqiyatsiz so&apos;rov yo&apos;q.</EmptyState>
            ) : (
              <BarList
                items={overview.data.statusCounts.map((s) => ({
                  key: s.status,
                  label: STATUS_LABELS[s.status] ?? s.status,
                  value: s.count,
                  display: formatInt(s.count),
                }))}
              />
            )}
          </Panel>
          <Panel title="Xato kodlari" description="Eng ko'p uchraydigan 8 tasi">
            {!breakdowns.ok ? (
              <SectionError what="Xato kodlari" />
            ) : breakdowns.data.errorCodes.length === 0 ? (
              <EmptyState>Xato kodi yozilmagan.</EmptyState>
            ) : (
              <BarList
                items={breakdowns.data.errorCodes.map((e) => ({
                  key: e.code,
                  label: e.code,
                  value: e.count,
                  display: formatInt(e.count),
                }))}
              />
            )}
          </Panel>
          <Panel title="Eng qimmat foydalanuvchilar" description="Top 10, taxminiy xarajat">
            {!breakdowns.ok ? (
              <SectionError what="Foydalanuvchilar" />
            ) : breakdowns.data.topUsers.length === 0 ? (
              <EmptyState>Ma&apos;lumot yo&apos;q.</EmptyState>
            ) : (
              <ul className="divide-y divide-white/5">
                {breakdowns.data.topUsers.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <Link
                      href={`/super-admin/users/${u.id}`}
                      className="min-w-0 hover:text-cyan-200"
                    >
                      <span className="block truncate text-slate-100">{u.name}</span>
                      <span className="block truncate text-xs text-slate-500">
                        {u.email ?? "—"} · {formatInt(u.requests)} ta so&apos;rov
                      </span>
                    </Link>
                    <span className="shrink-0 text-slate-200 tabular-nums">
                      {formatUsdFine(u.costUsd)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </AdminShell>
  );
}
