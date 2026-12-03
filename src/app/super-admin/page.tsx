import { redirect } from "next/navigation";
import { getAdminActor } from "@/lib/admin/authz";
import { parseDateRange } from "@/lib/admin/date-range";
import { getDashboardData } from "@/lib/admin/queries/dashboard";
import { getFeatureLabel } from "@/lib/super-admin-analytics";
import { AdminShell } from "@/components/admin/control-center/admin-shell";
import { RangeFilter } from "@/components/admin/control-center/range-filter";
import { EmptyState, KpiCard, Panel, SectionError } from "@/components/admin/control-center/panel";
import { DailyChart } from "@/components/admin/control-center/daily-chart";
import { BarList, PlanSplit } from "@/components/admin/control-center/breakdowns";
import { CHART } from "@/components/admin/control-center/theme";
import {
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
    <AdminShell active="/super-admin">
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-cyan-300/80 uppercase">
              Umumiy ko&apos;rinish
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">Dashboard</h1>
            <p className="mt-1 text-sm text-slate-400">
              {rangeLabel} · Toshkent vaqti · barcha raqamlar bazadagi yozuvlardan
            </p>
          </div>
          <RangeFilter range={range} basePath="/super-admin" />
        </header>

        {kpis.ok ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Tushum"
              value={formatUzs(kpis.data.revenueUzs.current)}
              comparison={kpis.data.revenueUzs}
              note="to'langan tranzaksiyalar"
            />
            <KpiCard
              label="To'lovlar soni"
              value={formatInt(kpis.data.paidPayments.current)}
              comparison={kpis.data.paidPayments}
            />
            <KpiCard
              label="Yangi foydalanuvchilar"
              value={formatInt(kpis.data.newUsers.current)}
              comparison={kpis.data.newUsers}
            />
            <KpiCard
              label="Faol foydalanuvchilar"
              value={formatInt(kpis.data.activeUsers)}
              note="oxirgi tashrifi shu davrda"
            />
            <KpiCard
              label="AI so'rovlari"
              value={formatInt(kpis.data.aiRequests.current)}
              comparison={kpis.data.aiRequests}
              note={
                kpis.data.aiRequests.current > 0
                  ? `${formatPercent((kpis.data.aiSuccessful / kpis.data.aiRequests.current) * 100)} muvaffaqiyatli`
                  : undefined
              }
            />
            <KpiCard
              label="AI xarajati (taxminiy)"
              value={formatUsd(kpis.data.aiCostUsd.current)}
              comparison={kpis.data.aiCostUsd}
              higherIsBetter={false}
              note="so'rov tokenlari bo'yicha"
            />
            <KpiCard
              label="Yaratilgan hujjatlar"
              value={formatInt(kpis.data.documents.current)}
              comparison={kpis.data.documents}
            />
            <KpiCard
              label="Jami foydalanuvchilar"
              value={formatInt(kpis.data.totalUsers)}
              note={`${formatInt(kpis.data.paidPlanUsers)} tasi PRO/PREMIUM tarifda`}
            />
          </div>
        ) : (
          <SectionError what="Asosiy ko'rsatkichlar" />
        )}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel
            title="Tushum, kunlar bo'yicha"
            description="To'langan tranzaksiyalar summasi, so'm"
          >
            {series.ok ? (
              <DailyChart label="Tushum" points={series.data.revenueUzs} format="uzs" />
            ) : (
              <SectionError what="Tushum grafigi" />
            )}
          </Panel>
          <Panel
            title="Yangi foydalanuvchilar"
            description="Ro'yxatdan o'tganlar soni, kunlar bo'yicha"
          >
            {series.ok ? (
              <DailyChart
                label="Yangi foydalanuvchilar"
                points={series.data.newUsers}
                format="int"
              />
            ) : (
              <SectionError what="Foydalanuvchilar grafigi" />
            )}
          </Panel>
          <Panel title="AI so'rovlari" description="Gemini so'rovlari soni, kunlar bo'yicha">
            {series.ok ? (
              <DailyChart label="AI so'rovlari" points={series.data.aiRequests} format="int" />
            ) : (
              <SectionError what="AI grafigi" />
            )}
          </Panel>
          <Panel
            title="AI xarajati (taxminiy)"
            description="AIUsage yozuvlaridagi taxminiy narx, USD (barcha modellar uchun bir xil stavka). Batafsil: AI tahlili."
          >
            {series.ok ? (
              <DailyChart
                label="AI xarajati"
                points={series.data.aiCostUsd}
                format="usd"
                color={CHART.series3}
              />
            ) : (
              <SectionError what="AI xarajati grafigi" />
            )}
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Panel title="Tushum provayderlar bo'yicha" description="Tanlangan davr">
            {!breakdowns.ok ? (
              <SectionError what="Provayderlar" />
            ) : breakdowns.data.revenueByProvider.length === 0 ? (
              <EmptyState>Bu davrda to&apos;lov yo&apos;q.</EmptyState>
            ) : (
              <BarList
                items={breakdowns.data.revenueByProvider.map((p) => ({
                  key: p.provider,
                  label: PROVIDER_LABELS[p.provider] ?? p.provider,
                  value: p.totalUzs,
                  display: formatUzs(p.totalUzs),
                  detail: `${formatInt(p.count)} ta`,
                }))}
              />
            )}
          </Panel>
          <Panel title="AI funksiyalari" description="So'rovlar soni, tanlangan davr">
            {!breakdowns.ok ? (
              <SectionError what="AI funksiyalari" />
            ) : breakdowns.data.aiByFeature.length === 0 ? (
              <EmptyState>Bu davrda AI so&apos;rovi yo&apos;q.</EmptyState>
            ) : (
              <BarList
                items={breakdowns.data.aiByFeature.slice(0, 7).map((f) => ({
                  key: f.feature,
                  label: getFeatureLabel(f.feature),
                  value: f.requests,
                  display: formatInt(f.requests),
                  detail: formatUsd(f.costUsd),
                }))}
              />
            )}
          </Panel>
          <Panel title="Tariflar bo'yicha foydalanuvchilar" description="Hozirgi holat">
            {breakdowns.ok ? (
              <PlanSplit rows={breakdowns.data.usersByPlan} />
            ) : (
              <SectionError what="Tariflar" />
            )}
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel title="Oxirgi ro'yxatdan o'tganlar">
            {!recentSignups.ok ? (
              <SectionError what="Yangi foydalanuvchilar" />
            ) : recentSignups.data.length === 0 ? (
              <EmptyState>Hali foydalanuvchi yo&apos;q.</EmptyState>
            ) : (
              <ul className="divide-y divide-white/5">
                {recentSignups.data.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate text-slate-100">{u.name}</p>
                      <p className="truncate text-xs text-slate-500">{u.email ?? "email yo'q"}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs font-medium text-slate-300">{u.plan}</p>
                      <p className="text-[11px] text-slate-500">{formatDateTime(u.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Oxirgi to'lovlar">
            {!recentPayments.ok ? (
              <SectionError what="To'lovlar" />
            ) : recentPayments.data.length === 0 ? (
              <EmptyState>Hali to&apos;lov yo&apos;q.</EmptyState>
            ) : (
              <ul className="divide-y divide-white/5">
                {recentPayments.data.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate text-slate-100">{t.userName}</p>
                      <p className="text-xs text-slate-500">
                        {PROVIDER_LABELS[t.provider] ?? t.provider} ·{" "}
                        {ITEM_LABELS[t.itemType ?? ""] ?? t.itemType ?? "—"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-medium text-slate-50 tabular-nums">
                        {formatUzs(t.amountUzs)}
                      </p>
                      <p className="text-[11px] text-slate-500">{formatDateTime(t.createdAt)}</p>
                    </div>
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
