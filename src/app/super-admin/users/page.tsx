import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { getAdminActor } from "@/lib/admin/authz";
import {
  listUsers,
  parseUserFilters,
  userFiltersToQuery,
  USERS_PAGE_SIZE,
  type UserFilters,
} from "@/lib/admin/queries/users";
import { AdminShell } from "@/components/admin/control-center/admin-shell";
import { EmptyState, Panel, SectionError } from "@/components/admin/control-center/panel";
import { Badge, Initials, PLAN_TONE, ROLE_TONE } from "@/components/admin/control-center/badge";
import { formatDateTime, formatInt } from "@/components/admin/control-center/format";

export const dynamic = "force-dynamic";

const selectClass =
  "rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-2 text-xs text-slate-200 [color-scheme:dark] focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60";

function FilterSelect({
  name,
  label,
  value,
  options,
}: {
  name: string;
  label: string;
  value: string;
  options: Array<[string, string]>;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] text-slate-500">{label}</span>
      <select name={name} defaultValue={value} className={selectClass}>
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

function Filters({ filters }: { filters: UserFilters }) {
  return (
    <form method="get" className="flex flex-wrap items-end gap-2" role="search">
      <label className="flex min-w-[16rem] flex-1 flex-col gap-1">
        <span className="text-[11px] text-slate-500">Qidirish</span>
        <span className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
            aria-hidden
          />
          <input
            type="search"
            name="q"
            defaultValue={filters.q}
            maxLength={100}
            placeholder="Ism, email, username, telefon yoki ID"
            className="w-full rounded-lg border border-white/10 bg-slate-900/80 py-2 pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60"
          />
        </span>
      </label>
      <FilterSelect
        name="plan"
        label="Tarif"
        value={filters.plan}
        options={[
          ["", "Barchasi"],
          ["FREE", "FREE"],
          ["PRO", "PRO"],
          ["PREMIUM", "PREMIUM"],
        ]}
      />
      <FilterSelect
        name="role"
        label="Rol"
        value={filters.role}
        options={[
          ["", "Barchasi"],
          ["USER", "USER"],
          ["ADMIN", "ADMIN"],
          ["SUPER_ADMIN", "SUPER_ADMIN"],
        ]}
      />
      <FilterSelect
        name="auth"
        label="Kirish usuli"
        value={filters.auth}
        options={[
          ["", "Barchasi"],
          ["google", "Google"],
          ["password", "Email va parol"],
        ]}
      />
      <FilterSelect
        name="telegram"
        label="Telegram"
        value={filters.telegram}
        options={[
          ["", "Barchasi"],
          ["yes", "Ulangan"],
          ["no", "Ulanmagan"],
        ]}
      />
      <FilterSelect
        name="status"
        label="Holat"
        value={filters.status}
        options={[
          ["active", "Faol hisoblar"],
          ["deleted", "O'chirilgan hisoblar"],
        ]}
      />
      <FilterSelect
        name="sort"
        label="Tartib"
        value={filters.sort}
        options={[
          ["new", "Eng yangi"],
          ["old", "Eng eski"],
          ["seen", "Oxirgi faollik"],
          ["ai", "Eng ko'p AI so'rovi"],
        ]}
      />
      <button
        type="submit"
        className="rounded-lg bg-blue-500/20 px-4 py-2 text-xs font-medium text-cyan-200 hover:bg-blue-500/30"
      >
        Qo&apos;llash
      </button>
      <Link
        href="/super-admin/users"
        className="rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-white/5 hover:text-slate-200"
      >
        Tozalash
      </Link>
    </form>
  );
}

export default async function SuperAdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await getAdminActor("SUPER_ADMIN"))) {
    redirect("/dashboard?error=access_denied");
  }

  const filters = parseUserFilters(await searchParams);
  const result = await listUsers(filters).catch((error: unknown) => {
    console.error("[ADMIN_USERS_LIST]", error instanceof Error ? error.message : error);
    return null;
  });

  const firstShown = result && result.total > 0 ? (result.page - 1) * USERS_PAGE_SIZE + 1 : 0;
  const lastShown = result ? firstShown + result.rows.length - (result.rows.length ? 1 : 0) : 0;

  return (
    <AdminShell active="/super-admin/users">
      <div className="flex flex-col gap-6">
        <header>
          <p className="text-xs font-medium tracking-wide text-cyan-300/80 uppercase">Boshqaruv</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">
            Foydalanuvchilar
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Qidirish, saralash va har bir foydalanuvchining to&apos;liq kartasi.
          </p>
        </header>

        <Filters filters={filters} />

        <Panel
          title={result ? `${formatInt(result.total)} ta foydalanuvchi` : "Foydalanuvchilar"}
          description={
            result && result.total > 0
              ? `${formatInt(firstShown)}–${formatInt(lastShown)} ko'rsatilmoqda`
              : undefined
          }
        >
          {!result ? (
            <SectionError what="Foydalanuvchilar ro'yxati" />
          ) : result.rows.length === 0 ? (
            <EmptyState>Filtrga mos foydalanuvchi topilmadi.</EmptyState>
          ) : (
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-white/10 text-[11px] text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Foydalanuvchi</th>
                    <th className="px-3 py-2.5 font-medium">Kirish</th>
                    <th className="px-3 py-2.5 font-medium">Tarif</th>
                    <th className="px-3 py-2.5 font-medium">Rol</th>
                    <th className="px-3 py-2.5 text-right font-medium">AI</th>
                    <th className="px-3 py-2.5 text-right font-medium">Hujjat</th>
                    <th className="px-3 py-2.5 text-right font-medium">To&apos;lov</th>
                    <th className="px-3 py-2.5 text-right font-medium">Token</th>
                    <th className="px-3 py-2.5 font-medium">Oxirgi faollik</th>
                    <th className="px-5 py-2.5 font-medium">Ro&apos;yxatdan o&apos;tgan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {result.rows.map((u) => {
                    const name = u.displayName || u.name || u.username || "Nomsiz";
                    const providers = new Set(u.accounts.map((a) => a.provider));
                    const locked = u.lockedUntil && u.lockedUntil > new Date();
                    return (
                      <tr key={u.id} className="transition-colors hover:bg-white/[0.03]">
                        <td className="px-5 py-2.5">
                          <Link
                            href={`/super-admin/users/${u.id}`}
                            className="group flex items-center gap-3"
                          >
                            <Initials name={name} />
                            <span className="min-w-0">
                              <span className="block max-w-[220px] truncate font-medium text-slate-100 group-hover:text-cyan-200">
                                {name}
                              </span>
                              <span className="block max-w-[220px] truncate text-xs text-slate-500">
                                {u.email ?? "email yo'q"}
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="flex flex-wrap gap-1">
                            {providers.has("google") && <Badge>Google</Badge>}
                            {providers.has("github") && <Badge>GitHub</Badge>}
                            {u.isTelegramLinked && <Badge tone="cyan">Telegram</Badge>}
                            {u.twoFactorEnabled && <Badge tone="emerald">2FA</Badge>}
                            {locked && <Badge tone="rose">Bloklangan</Badge>}
                            {u.deletedAt && <Badge tone="rose">O&apos;chirilgan</Badge>}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge tone={PLAN_TONE[u.plan]}>{u.plan}</Badge>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge tone={ROLE_TONE[u.role]}>{u.role}</Badge>
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-300 tabular-nums">
                          {formatInt(u._count.aiusages)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-300 tabular-nums">
                          {formatInt(u._count.documents)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-300 tabular-nums">
                          {formatInt(u._count.transactions)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-300 tabular-nums">
                          {formatInt(u.academicTokens)}
                        </td>
                        <td className="px-3 py-2.5 text-xs whitespace-nowrap text-slate-400">
                          {u.lastSeenAt ? formatDateTime(u.lastSeenAt.toISOString()) : "—"}
                        </td>
                        <td className="px-5 py-2.5 text-xs whitespace-nowrap text-slate-400">
                          {formatDateTime(u.createdAt.toISOString())}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {result && result.pageCount > 1 && (
            <nav
              aria-label="Sahifalar"
              className="mt-4 flex items-center justify-between border-t border-white/5 pt-4 text-xs"
            >
              {result.page > 1 ? (
                <Link
                  href={`/super-admin/users${userFiltersToQuery(filters, { page: result.page - 1 })}`}
                  className="rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/5"
                >
                  ← Oldingi
                </Link>
              ) : (
                <span />
              )}
              <span className="text-slate-500">
                {formatInt(result.page)} / {formatInt(result.pageCount)}
              </span>
              {result.page < result.pageCount ? (
                <Link
                  href={`/super-admin/users${userFiltersToQuery(filters, { page: result.page + 1 })}`}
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
