import Link from "next/link";
import { redirect } from "next/navigation";
import { Download, Search } from "lucide-react";
import { getAdminActor } from "@/lib/admin/authz";
import { reconcilePendingPayx } from "@/lib/billing/payx";
import { confirmPaymentAction } from "./actions";
import { parseDateRange, type DateRange } from "@/lib/admin/date-range";
import {
  getFinanceData,
  listTransactions,
  parseTransactionFilters,
  statusGroup,
  TRANSACTIONS_PAGE_SIZE,
  type StatusGroup,
  type TransactionFilters,
} from "@/lib/admin/queries/finance";
import { AdminShell } from "@/components/admin/control-center/admin-shell";
import { RangeFilter } from "@/components/admin/control-center/range-filter";
import { EmptyState, KpiCard, Panel, SectionError } from "@/components/admin/control-center/panel";
import { DailyChart } from "@/components/admin/control-center/daily-chart";
import { BarList } from "@/components/admin/control-center/breakdowns";
import { Badge, PLAN_TONE, type BadgeTone } from "@/components/admin/control-center/badge";
import {
  formatDateTime,
  formatDay,
  formatInt,
  formatPercent,
  formatUzs,
} from "@/components/admin/control-center/format";

export const dynamic = "force-dynamic";

const PROVIDER_LABELS: Record<string, string> = { PAYME: "Payme", CLICK: "Click", PAYX: "PayX" };
const ITEM_LABELS: Record<string, string> = { SUBSCRIPTION: "Obuna", TOKEN_PACK: "Token paketi" };
const STATUS_LABELS: Record<StatusGroup, string> = {
  PAID: "To'langan",
  PENDING: "Kutilmoqda",
  CANCELED: "Bekor qilingan",
  FAILED: "Xato",
  OTHER: "Boshqa",
};
const RESULT_MESSAGES: Record<string, { tone: "ok" | "error"; text: string }> = {
  PAYMENT_CONFIRMED: {
    tone: "ok",
    text: "To'lov tasdiqlandi: tarif yoki tokenlar foydalanuvchiga berildi va Telegramga xabar yuborildi.",
  },
  NOT_PENDING: { tone: "error", text: "Bu to'lov endi kutilayotgan holatda emas." },
  TRANSACTION_NOT_FOUND: { tone: "error", text: "To'lov topilmadi." },
  INVALID_INPUT: { tone: "error", text: "Noto'g'ri so'rov." },
  FORBIDDEN: { tone: "error", text: "Bu amal faqat Super Admin uchun." },
};

const STATUS_TONE: Record<StatusGroup, BadgeTone> = {
  PAID: "emerald",
  PENDING: "amber",
  CANCELED: "neutral",
  FAILED: "rose",
  OTHER: "neutral",
};

/** Range and table filters together, so every link keeps the whole view. */
function financeQuery(range: DateRange, filters: TransactionFilters, page?: number): string {
  const query = new URLSearchParams();
  if (range.preset === "custom") {
    query.set("from", range.from);
    query.set("to", range.to);
  } else {
    query.set("range", range.preset);
  }
  if (filters.q) query.set("q", filters.q);
  if (filters.status) query.set("status", filters.status);
  if (filters.provider) query.set("provider", filters.provider);
  if (filters.itemType) query.set("item", filters.itemType);
  if (page && page > 1) query.set("page", String(page));
  return `?${query.toString()}`;
}

const controlClass =
  "rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-2 text-xs text-slate-200 [color-scheme:dark] focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60";

export default async function SuperAdminFinancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await getAdminActor("SUPER_ADMIN"))) {
    redirect("/dashboard?error=access_denied");
  }

  // Payments PayX took but never reported by webhook are picked up here.
  await reconcilePendingPayx({ sinceHours: 24 * 7 });

  const params = await searchParams;
  const range = parseDateRange(params);
  const filters = parseTransactionFilters(params);
  const resultKey = typeof params.r === "string" ? params.r : "";
  const result = RESULT_MESSAGES[resultKey];
  const [{ revenue, subscriptions }, transactions] = await Promise.all([
    getFinanceData(range),
    listTransactions(filters, range).catch((error: unknown) => {
      console.error("[ADMIN_FINANCE_TRANSACTIONS]", error instanceof Error ? error.message : error);
      return null;
    }),
  ]);

  const rangeLabel =
    range.from === range.to
      ? formatDay(range.from)
      : `${formatDay(range.from)} — ${formatDay(range.to)}`;
  const created = revenue.ok
    ? Object.values(revenue.data.statusCounts).reduce((sum, n) => sum + n, 0)
    : 0;

  return (
    <AdminShell active="/super-admin/finance">
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-cyan-300/80 uppercase">Moliya</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">
              Tushum va obunalar
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {rangeLabel} · Toshkent vaqti · Payme, Click va PayX tranzaksiyalaridan
            </p>
          </div>
          <RangeFilter range={range} basePath="/super-admin/finance" />
        </header>

        {result && (
          <p
            role="status"
            className={`rounded-lg border px-4 py-2.5 text-sm ${
              result.tone === "ok"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                : "border-rose-500/30 bg-rose-500/10 text-rose-200"
            }`}
          >
            {result.text}
          </p>
        )}

        {revenue.ok ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Tushum"
              value={formatUzs(revenue.data.revenueUzs.current)}
              comparison={revenue.data.revenueUzs}
            />
            <KpiCard
              label="To'lovlar soni"
              value={formatInt(revenue.data.paidCount.current)}
              comparison={revenue.data.paidCount}
            />
            <KpiCard
              label="To'lagan foydalanuvchilar"
              value={formatInt(revenue.data.payingUsers)}
              note={`o'rtacha ${formatUzs(revenue.data.arppuUzs)} / kishi`}
            />
            <KpiCard
              label="To'lovga yetgan checkout'lar"
              value={
                created > 0 ? formatPercent((revenue.data.statusCounts.PAID / created) * 100) : "—"
              }
              note={`${formatInt(created)} ta yaratilgan tranzaksiyadan`}
            />
          </div>
        ) : (
          <SectionError what="Tushum ko'rsatkichlari" />
        )}

        {subscriptions.ok ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="MRR (oylik takroriy tushum)"
              value={formatUzs(subscriptions.data.mrrUzs)}
              note="hozir amal qilayotgan to'langan obunalardan; yillik ÷ 12"
            />
            <KpiCard
              label="To'lov bilan faol obunachilar"
              value={formatInt(subscriptions.data.payingSubscribers)}
              note={`PRO ${formatInt(subscriptions.data.activePaidPlans.PRO)} · PREMIUM ${formatInt(subscriptions.data.activePaidPlans.PREMIUM)} tarifda jami`}
            />
            <KpiCard
              label="To'lovsiz faol tariflar"
              value={formatInt(subscriptions.data.unpaidActivePlans)}
              note="admin bergan yoki to'lovi topilmagan"
            />
            <KpiCard
              label="Muddati tugagan obunalar"
              value={formatInt(subscriptions.data.expiredInRange)}
              note="tanlangan davrda tugagan"
            />
          </div>
        ) : (
          <SectionError what="Obuna ko'rsatkichlari" />
        )}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <Panel
            title="Tushum, kunlar bo'yicha"
            description="To'langan tranzaksiyalar summasi"
            className="xl:col-span-2"
          >
            {revenue.ok ? (
              <DailyChart label="Tushum" points={revenue.data.daily} format="uzs" />
            ) : (
              <SectionError what="Tushum grafigi" />
            )}
          </Panel>
          <Panel title="7 kun ichida tugaydigan obunalar" description="Eng yaqini birinchi">
            {!subscriptions.ok ? (
              <SectionError what="Tugaydigan obunalar" />
            ) : subscriptions.data.expiringSoon.length === 0 ? (
              <EmptyState>Yaqin 7 kunda tugaydigan obuna yo&apos;q.</EmptyState>
            ) : (
              <ul className="divide-y divide-white/5">
                {subscriptions.data.expiringSoon.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <Link
                      href={`/super-admin/users/${u.id}`}
                      className="min-w-0 hover:text-cyan-200"
                    >
                      <span className="block truncate text-slate-100">{u.name}</span>
                      <span className="block truncate text-xs text-slate-500">
                        {u.email ?? "—"}
                      </span>
                    </Link>
                    <span className="shrink-0 text-right">
                      <Badge tone={PLAN_TONE[u.plan]}>{u.plan}</Badge>
                      <span className="mt-1 block text-[11px] text-slate-500">
                        {formatDateTime(u.subscriptionEndDate)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Panel title="Provayderlar bo'yicha" description="To'langan, tanlangan davr">
            {!revenue.ok ? (
              <SectionError what="Provayderlar" />
            ) : revenue.data.byProvider.length === 0 ? (
              <EmptyState>Bu davrda to&apos;lov yo&apos;q.</EmptyState>
            ) : (
              <BarList
                items={revenue.data.byProvider.map((p) => ({
                  key: p.provider,
                  label: PROVIDER_LABELS[p.provider] ?? p.provider,
                  value: p.totalUzs,
                  display: formatUzs(p.totalUzs),
                  detail: `${formatInt(p.count)} ta`,
                }))}
              />
            )}
          </Panel>
          <Panel title="Mahsulot bo'yicha" description="Obuna va token paketlari">
            {!revenue.ok ? (
              <SectionError what="Mahsulotlar" />
            ) : revenue.data.byItemType.length === 0 ? (
              <EmptyState>Bu davrda to&apos;lov yo&apos;q.</EmptyState>
            ) : (
              <BarList
                items={revenue.data.byItemType.map((i) => ({
                  key: i.itemType,
                  label: ITEM_LABELS[i.itemType] ?? i.itemType,
                  value: i.totalUzs,
                  display: formatUzs(i.totalUzs),
                  detail: `${formatInt(i.count)} ta`,
                }))}
              />
            )}
          </Panel>
          <Panel
            title="Tranzaksiya natijalari"
            description="Davrda yaratilgan barcha tranzaksiyalar"
          >
            {!revenue.ok ? (
              <SectionError what="Natijalar" />
            ) : created === 0 ? (
              <EmptyState>Bu davrda tranzaksiya yo&apos;q.</EmptyState>
            ) : (
              <BarList
                max={created}
                items={(Object.keys(STATUS_LABELS) as StatusGroup[])
                  .filter((s) => revenue.data.statusCounts[s] > 0)
                  .map((s) => ({
                    key: s,
                    label: STATUS_LABELS[s],
                    value: revenue.data.statusCounts[s],
                    display: formatInt(revenue.data.statusCounts[s]),
                    detail: formatPercent((revenue.data.statusCounts[s] / created) * 100),
                  }))}
              />
            )}
          </Panel>
        </div>

        <Panel
          title="Tranzaksiyalar"
          description={
            transactions
              ? `${formatInt(transactions.total)} ta · jami ${formatUzs(transactions.sumUzs)} (filtr bo'yicha, barcha holatlar)`
              : undefined
          }
          action={
            <a
              href={`/api/admin/finance/export${financeQuery(range, filters)}`}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/5"
            >
              <Download className="h-3.5 w-3.5" aria-hidden />
              CSV
            </a>
          }
        >
          <form method="get" className="mb-4 flex flex-wrap items-end gap-2" role="search">
            {range.preset === "custom" ? (
              <>
                <input type="hidden" name="from" value={range.from} />
                <input type="hidden" name="to" value={range.to} />
              </>
            ) : (
              <input type="hidden" name="range" value={range.preset} />
            )}
            <label className="relative min-w-[14rem] flex-1">
              <span className="sr-only">Qidirish</span>
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
                aria-hidden
              />
              <input
                type="search"
                name="q"
                defaultValue={filters.q}
                maxLength={100}
                placeholder="Foydalanuvchi ismi, email, tranzaksiya yoki user ID"
                className="w-full rounded-lg border border-white/10 bg-slate-900/80 py-2 pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60"
              />
            </label>
            <select
              name="status"
              defaultValue={filters.status}
              aria-label="Holat"
              className={controlClass}
            >
              <option value="">Barcha holatlar</option>
              <option value="PAID">To&apos;langan</option>
              <option value="PENDING">Kutilmoqda</option>
              <option value="CANCELED">Bekor qilingan</option>
              <option value="FAILED">Xato</option>
            </select>
            <select
              name="provider"
              defaultValue={filters.provider}
              aria-label="Provayder"
              className={controlClass}
            >
              <option value="">Barcha provayderlar</option>
              <option value="payme">Payme</option>
              <option value="click">Click</option>
              <option value="payx">PayX</option>
            </select>
            <select
              name="item"
              defaultValue={filters.itemType}
              aria-label="Mahsulot"
              className={controlClass}
            >
              <option value="">Barcha mahsulotlar</option>
              <option value="SUBSCRIPTION">Obuna</option>
              <option value="TOKEN_PACK">Token paketi</option>
            </select>
            <button
              type="submit"
              className="rounded-lg bg-blue-500/20 px-4 py-2 text-xs font-medium text-cyan-200 hover:bg-blue-500/30"
            >
              Qo&apos;llash
            </button>
          </form>

          {!transactions ? (
            <SectionError what="Tranzaksiyalar" />
          ) : transactions.rows.length === 0 ? (
            <EmptyState>Filtrga mos tranzaksiya topilmadi.</EmptyState>
          ) : (
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-white/10 text-[11px] text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Sana</th>
                    <th className="px-3 py-2.5 font-medium">Foydalanuvchi</th>
                    <th className="px-3 py-2.5 font-medium">Mahsulot</th>
                    <th className="px-3 py-2.5 font-medium">Provayder</th>
                    <th className="px-3 py-2.5 font-medium">Holat</th>
                    <th className="px-5 py-2.5 text-right font-medium">Summa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {transactions.rows.map((t) => {
                    const group = statusGroup(t.status);
                    const provider = t.provider.toUpperCase();
                    return (
                      <tr key={t.id} className="hover:bg-white/[0.03]">
                        <td className="px-5 py-2.5 text-xs whitespace-nowrap text-slate-400">
                          {formatDateTime(t.createdAt.toISOString())}
                        </td>
                        <td className="px-3 py-2.5">
                          {t.user ? (
                            <Link
                              href={`/super-admin/users/${t.user.id}`}
                              className="block hover:text-cyan-200"
                            >
                              <span className="block max-w-[220px] truncate text-slate-100">
                                {t.user.displayName || t.user.name || "—"}
                              </span>
                              <span className="block max-w-[220px] truncate text-xs text-slate-500">
                                {t.user.email ?? "—"}
                              </span>
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-300">
                          {ITEM_LABELS[t.itemType ?? "SUBSCRIPTION"] ?? t.itemType}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-300">
                          {PROVIDER_LABELS[provider] ?? provider}
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge tone={STATUS_TONE[group]}>
                            {group === "OTHER" ? t.status : STATUS_LABELS[group]}
                          </Badge>
                          {group === "PENDING" && (
                            <details className="mt-1.5 text-xs">
                              <summary className="cursor-pointer text-cyan-300 hover:text-cyan-200">
                                To&apos;landi deb tasdiqlash
                              </summary>
                              <form
                                action={confirmPaymentAction}
                                className="mt-2 max-w-[240px] space-y-2"
                              >
                                <input type="hidden" name="id" value={t.id} />
                                <p className="text-slate-400">
                                  Faqat pul {PROVIDER_LABELS[provider] ?? provider} kabinetida
                                  tushganini ko&apos;rgan bo&apos;lsangiz bosing: foydalanuvchiga
                                  xarid beriladi.
                                </p>
                                <button
                                  type="submit"
                                  className="rounded-md bg-emerald-500/15 px-2.5 py-1 font-medium text-emerald-300 hover:bg-emerald-500/25"
                                >
                                  Ha, pul tushgan
                                </button>
                              </form>
                            </details>
                          )}
                        </td>
                        <td className="px-5 py-2.5 text-right font-medium text-slate-100 tabular-nums">
                          {formatUzs(t.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {transactions && transactions.pageCount > 1 && (
            <nav
              aria-label="Sahifalar"
              className="mt-4 flex items-center justify-between border-t border-white/5 pt-4 text-xs"
            >
              {transactions.page > 1 ? (
                <Link
                  href={`/super-admin/finance${financeQuery(range, filters, transactions.page - 1)}`}
                  className="rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/5"
                >
                  ← Oldingi
                </Link>
              ) : (
                <span />
              )}
              <span className="text-slate-500">
                {formatInt(transactions.page)} / {formatInt(transactions.pageCount)} · sahifada{" "}
                {TRANSACTIONS_PAGE_SIZE} ta
              </span>
              {transactions.page < transactions.pageCount ? (
                <Link
                  href={`/super-admin/finance${financeQuery(range, filters, transactions.page + 1)}`}
                  className="rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/5"
                >
                  Keyingi →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </Panel>
      </div>
    </AdminShell>
  );
}
