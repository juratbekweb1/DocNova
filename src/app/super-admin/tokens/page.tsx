import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminActor } from "@/lib/admin/authz";
import { parseDateRange } from "@/lib/admin/date-range";
import { getTokenData } from "@/lib/admin/queries/tokens";
import { AdminShell } from "@/components/admin/control-center/admin-shell";
import { RangeFilter } from "@/components/admin/control-center/range-filter";
import { EmptyState, KpiCard, Panel, SectionError } from "@/components/admin/control-center/panel";
import { DailyChart } from "@/components/admin/control-center/daily-chart";
import { BarList } from "@/components/admin/control-center/breakdowns";
import {
  formatDateTime,
  formatDay,
  formatInt,
  formatUzs,
} from "@/components/admin/control-center/format";

export const dynamic = "force-dynamic";

export default async function SuperAdminTokensPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await getAdminActor("SUPER_ADMIN"))) {
    redirect("/dashboard?error=access_denied");
  }

  const range = parseDateRange(await searchParams);
  const { balances, sales, usage, adjustments } = await getTokenData(range);

  const rangeLabel =
    range.from === range.to
      ? formatDay(range.from)
      : `${formatDay(range.from)} — ${formatDay(range.to)}`;

  return (
    <AdminShell active="/super-admin/tokens">
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-cyan-300/80 uppercase">
              Token iqtisodiyoti
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">
              Akademik tokenlar
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {rangeLabel} · Toshkent vaqti · balanslar hozirgi holat bo&apos;yicha
            </p>
          </div>
          <RangeFilter range={range} basePath="/super-admin/tokens" />
        </header>

        <p className="rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3 text-xs leading-relaxed text-slate-400">
          Tokenlar uchun alohida jurnal yo&apos;q: balans foydalanuvchi yozuvida saqlanadi. Shu
          sababli sotuvlar to&apos;lovlardan, sarf esa akademik generatsiyalardan olinadi. FREE
          tarifda har bir muvaffaqiyatli akademik generatsiya 1 token sarflaydi; PRO/PREMIUM esa
          oylik limitdan oshgandagina token sarflaydi va bu alohida yozilmaydi.
        </p>

        {balances.ok ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Muomaladagi tokenlar"
              value={formatInt(balances.data.inCirculation)}
              note="barcha faol foydalanuvchilar balansi"
            />
            <KpiCard
              label="Tokeni bor foydalanuvchilar"
              value={formatInt(balances.data.holders)}
              note={`${formatInt(balances.data.empty)} kishida 0 ta`}
            />
            {sales.ok ? (
              <>
                <KpiCard
                  label="Sotilgan tokenlar"
                  value={formatInt(sales.data.tokens.current)}
                  comparison={sales.data.tokens}
                />
                <KpiCard
                  label="Token tushumi"
                  value={formatUzs(sales.data.revenueUzs.current)}
                  comparison={sales.data.revenueUzs}
                />
              </>
            ) : (
              <SectionError what="Token sotuvlari" />
            )}
          </div>
        ) : (
          <SectionError what="Token balanslari" />
        )}

        {sales.ok && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Buyurtmalar" value={formatInt(sales.data.orders)} />
            <KpiCard label="Xaridorlar" value={formatInt(sales.data.buyers)} />
            <KpiCard
              label="1 token o'rtacha narxi"
              value={sales.data.tokens.current > 0 ? formatUzs(sales.data.avgPriceUzs) : "—"}
              note="haqiqatda to'langan summadan"
            />
            {usage.ok ? (
              <KpiCard
                label="FREE akademik generatsiyalar"
                value={formatInt(usage.data.freeSuccess)}
                note="≈ sarflangan tokenlar (FREE tarif)"
              />
            ) : (
              <SectionError what="Token sarfi" />
            )}
          </div>
        )}

        {sales.ok && (sales.data.unresolved > 0 || sales.data.partial) && (
          <p role="note" className="text-xs text-amber-300/90">
            {sales.data.unresolved > 0 &&
              `${formatInt(sales.data.unresolved)} ta to'lov summasi hech bir paketga mos kelmadi: tushumga qo'shildi, token soniga qo'shilmadi. `}
            {sales.data.partial && "Davr juda katta: faqat birinchi 20 000 ta to'lov hisoblandi."}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <Panel
            title="Sotilgan tokenlar, kunlar bo'yicha"
            description="To'langan token paketlaridan"
            className="xl:col-span-2"
          >
            {sales.ok ? (
              <DailyChart label="Sotilgan tokenlar" points={sales.data.daily} format="int" />
            ) : (
              <SectionError what="Sotuv grafigi" />
            )}
          </Panel>
          <Panel title="Paket hajmi bo'yicha" description="Tushum bo'yicha tartiblangan">
            {!sales.ok ? (
              <SectionError what="Paketlar" />
            ) : sales.data.byPackSize.length === 0 ? (
              <EmptyState>Bu davrda token sotilmagan.</EmptyState>
            ) : (
              <BarList
                items={sales.data.byPackSize.map((p) => ({
                  key: String(p.tokens),
                  label: `${p.tokens} ta token`,
                  value: p.revenueUzs,
                  display: formatUzs(p.revenueUzs),
                  detail: `${formatInt(p.orders)} ta buyurtma`,
                }))}
              />
            )}
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <Panel title="Balans taqsimoti" description="Faol foydalanuvchilar, hozirgi holat">
            {balances.ok ? (
              <BarList
                items={balances.data.distribution.map((d) => ({
                  key: d.bucket,
                  label: `${d.bucket} token`,
                  value: d.users,
                  display: `${formatInt(d.users)} kishi`,
                }))}
              />
            ) : (
              <SectionError what="Balans taqsimoti" />
            )}
          </Panel>

          <Panel
            title="Akademik generatsiyalar"
            description="Muvaffaqiyatli, so'rov paytidagi tarif bo'yicha"
          >
            {!usage.ok ? (
              <SectionError what="Generatsiyalar" />
            ) : usage.data.successByPlan.length === 0 ? (
              <EmptyState>Bu davrda akademik generatsiya yo&apos;q.</EmptyState>
            ) : (
              <>
                <BarList
                  items={usage.data.successByPlan.map((p) => ({
                    key: p.plan,
                    label: p.plan,
                    value: p.count,
                    display: formatInt(p.count),
                  }))}
                />
                <p className="mt-3 text-xs text-slate-500">
                  {formatInt(usage.data.refunded)} tasi qaytarildi (token/kredit qaytarilgan),{" "}
                  {formatInt(usage.data.failed)} tasi boshqa xato bilan tugadi. Yangi
                  foydalanuvchilar: {formatInt(usage.data.newUsers)} (har biri 3 ta, taklif orqali
                  kelgan bo&apos;lsa 4 ta token oladi).
                </p>
              </>
            )}
          </Panel>

          <Panel title="Eng ko'p tokeni borlar" description="Top 10">
            {!balances.ok ? (
              <SectionError what="Top foydalanuvchilar" />
            ) : balances.data.topHolders.length === 0 ? (
              <EmptyState>Hech kimda token yo&apos;q.</EmptyState>
            ) : (
              <ul className="divide-y divide-white/5">
                {balances.data.topHolders.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <Link
                      href={`/super-admin/users/${u.id}`}
                      className="min-w-0 hover:text-cyan-200"
                    >
                      <span className="block truncate text-slate-100">{u.name}</span>
                      <span className="block truncate text-xs text-slate-500">
                        {u.email ?? "—"}
                      </span>
                    </Link>
                    <span className="shrink-0 font-medium text-slate-200 tabular-nums">
                      {formatInt(u.tokens)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel
          title="Admin tuzatishlari"
          description="Foydalanuvchi kartasidan qo'shilgan yoki olingan tokenlar, audit logdan"
        >
          {!adjustments.ok ? (
            <SectionError what="Admin tuzatishlari" />
          ) : (
            <>
              <p className="mb-3 text-sm text-slate-300">
                Qo&apos;shildi:{" "}
                <span className="tabular-nums">+{formatInt(adjustments.data.added)}</span>
                {" · "}
                Olindi: <span className="tabular-nums">−{formatInt(adjustments.data.removed)}</span>
              </p>
              {adjustments.data.recent.length === 0 ? (
                <EmptyState>Bu davrda admin tuzatishi bo&apos;lmagan.</EmptyState>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="text-xs text-slate-500">
                      <tr>
                        <th scope="col" className="py-2 pr-4 font-medium">
                          Vaqt
                        </th>
                        <th scope="col" className="py-2 pr-4 font-medium">
                          Foydalanuvchi
                        </th>
                        <th scope="col" className="py-2 pr-4 text-right font-medium">
                          O&apos;zgarish
                        </th>
                        <th scope="col" className="py-2 pr-4 font-medium">
                          Sabab
                        </th>
                        <th scope="col" className="py-2 font-medium">
                          Admin
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {adjustments.data.recent.map((a) => (
                        <tr key={a.id}>
                          <td className="py-2 pr-4 whitespace-nowrap text-slate-400">
                            {formatDateTime(a.createdAt)}
                          </td>
                          <td className="py-2 pr-4">
                            <Link
                              href={`/super-admin/users/${a.userId}`}
                              className="font-mono text-xs text-slate-300 hover:text-cyan-200"
                            >
                              {a.userId}
                            </Link>
                          </td>
                          <td className="py-2 pr-4 text-right text-slate-100 tabular-nums">
                            {a.delta > 0 ? `+${a.delta}` : `−${Math.abs(a.delta)}`}
                          </td>
                          <td className="max-w-[280px] truncate py-2 pr-4 text-slate-300">
                            {a.reason || "—"}
                          </td>
                          <td className="py-2 text-slate-400">{a.actorEmail ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </Panel>
      </div>
    </AdminShell>
  );
}
