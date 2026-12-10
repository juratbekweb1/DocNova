import Link from "next/link";
import { redirect } from "next/navigation";
import { Ban, Gem, Search, Users, Zap } from "lucide-react";
import { getAdminActor } from "@/lib/admin/authz";
import {
  getUserOverview,
  listUsers,
  parseUserFilters,
  userFiltersToQuery,
  USERS_PAGE_SIZE,
  type UserFilters,
  type UserOverview,
} from "@/lib/admin/queries/users";
import { AdminShell } from "@/components/admin/control-center/admin-shell";
import { EmptyState, SectionError } from "@/components/admin/control-center/panel";
import { Badge, PLAN_TONE, ROLE_TONE } from "@/components/admin/control-center/badge";
import styles from "@/components/admin/control-center/admin-3d.module.css";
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

const AVATAR_GRADIENTS = [
  "linear-gradient(145deg,#bae6fd,#38bdf8)",
  "linear-gradient(145deg,#ddd6fe,#a78bfa)",
  "linear-gradient(145deg,#bbf7d0,#4ade80)",
  "linear-gradient(145deg,#fde68a,#f59e0b)",
  "linear-gradient(145deg,#fecdd3,#fb7185)",
  "linear-gradient(145deg,#cffafe,#22d3ee)",
];

/** Monthly academic-work allowance per plan, used only to size the token meter. */
const TOKEN_SCALE: Record<string, number> = { FREE: 3, PRO: 30, PREMIUM: 100 };

function Avatar({ name, seed }: { name: string; seed: string }) {
  const letters =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?";
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return (
    <span
      aria-hidden
      className={styles.avatar}
      style={{ background: AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length] }}
    >
      {letters}
    </span>
  );
}

function Spark({ color, path }: { color: string; path: string }) {
  return (
    <svg className={styles.spark} viewBox="0 0 200 34" preserveAspectRatio="none" aria-hidden>
      <path d={path} stroke={color} strokeWidth="2" fill="none" />
    </svg>
  );
}

function OverviewTiles({ overview }: { overview: UserOverview }) {
  const paidShare = overview.total
    ? ((overview.paid / overview.total) * 100).toFixed(1).replace(".", ",")
    : "0";
  return (
    <div className={styles.stats}>
      <div className={`${styles.tile} ${styles.blue}`}>
        <span className={styles.tileIcon}>
          <Users className="h-5 w-5" aria-hidden />
        </span>
        <p className={styles.tileLabel}>Jami foydalanuvchi</p>
        <p className={styles.tileValue}>{formatInt(overview.total)}</p>
        <p className={`${styles.tileHint} ${styles.tileHintUp}`}>
          ▲ +{formatInt(overview.newThisWeek)} shu hafta
        </p>
        <Spark
          color="#38bdf8"
          path="M0 30 L25 26 L50 28 L75 20 L100 22 L125 14 L150 16 L175 8 L200 6"
        />
      </div>
      <div className={`${styles.tile} ${styles.gold}`}>
        <span className={styles.tileIcon}>
          <Gem className="h-5 w-5" aria-hidden />
        </span>
        <p className={styles.tileLabel}>Pullik tarifda</p>
        <p className={styles.tileValue}>{formatInt(overview.paid)}</p>
        <p className={`${styles.tileHint} ${styles.tileHintUp}`}>{paidShare}% foydalanuvchilar</p>
        <Spark
          color="#f7b955"
          path="M0 28 L25 29 L50 24 L75 25 L100 18 L125 20 L150 12 L175 13 L200 9"
        />
      </div>
      <div className={`${styles.tile} ${styles.green}`}>
        <span className={styles.tileIcon}>
          <Zap className="h-5 w-5" aria-hidden />
        </span>
        <p className={styles.tileLabel}>Faol (24 soat)</p>
        <p className={styles.tileValue}>{formatInt(overview.activeToday)}</p>
        <p className={styles.tileHint}>oxirgi 24 soatda kirgan</p>
        <Spark
          color="#34d399"
          path="M0 24 L25 18 L50 22 L75 12 L100 16 L125 10 L150 18 L175 12 L200 14"
        />
      </div>
      <div className={`${styles.tile} ${styles.red}`}>
        <span className={styles.tileIcon}>
          <Ban className="h-5 w-5" aria-hidden />
        </span>
        <p className={styles.tileLabel}>Bloklangan</p>
        <p className={styles.tileValue}>{formatInt(overview.blocked)}</p>
        <p className={styles.tileHint}>hozir kirishi bloklangan</p>
      </div>
    </div>
  );
}

const PLAN_CHIPS: Array<[UserFilters["plan"], string]> = [
  ["", "Hammasi"],
  ["FREE", "Bepul"],
  ["PRO", "Pro"],
  ["PREMIUM", "Premium"],
];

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
  const [result, overview] = await Promise.all([
    listUsers(filters).catch((error: unknown) => {
      console.error("[ADMIN_USERS_LIST]", error instanceof Error ? error.message : error);
      return null;
    }),
    getUserOverview().catch((error: unknown) => {
      console.error("[ADMIN_USERS_OVERVIEW]", error instanceof Error ? error.message : error);
      return null;
    }),
  ]);

  const firstShown = result && result.total > 0 ? (result.page - 1) * USERS_PAGE_SIZE + 1 : 0;
  const lastShown = result ? firstShown + result.rows.length - (result.rows.length ? 1 : 0) : 0;

  return (
    <AdminShell active="/super-admin/users">
      <div className="flex flex-col gap-6">
        <header>
          <p className="text-xs text-slate-500">Ma&apos;lumotlar bazasi / Foydalanuvchilar</p>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-3xl font-black tracking-tight text-slate-50">Foydalanuvchilar</h1>
            <span className={styles.live}>
              <span className={styles.dot} aria-hidden />
              Jonli
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Qidirish, saralash va har bir foydalanuvchining to&apos;liq kartasi.
          </p>
        </header>

        {overview && <OverviewTiles overview={overview} />}

        <section className={`${styles.panel} p-5`} aria-label="Foydalanuvchilar ro'yxati">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-50">
                {result ? `${formatInt(result.total)} ta foydalanuvchi` : "Foydalanuvchilar"}
              </h2>
              {result && result.total > 0 && (
                <p className="text-xs text-slate-500">
                  {formatInt(firstShown)}–{formatInt(lastShown)} ko&apos;rsatilmoqda
                </p>
              )}
            </div>
            <nav aria-label="Tarif bo'yicha" className="flex flex-wrap gap-2">
              {PLAN_CHIPS.map(([plan, label]) => (
                <Link
                  key={label}
                  href={`/super-admin/users${userFiltersToQuery(filters, { plan, page: 1 })}`}
                  aria-current={filters.plan === plan ? "true" : undefined}
                  className={`${styles.chip} ${filters.plan === plan ? styles.chipActive : ""}`}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>

          <Filters filters={filters} />
          <div className="mt-4" />
          {!result ? (
            <SectionError what="Foydalanuvchilar ro'yxati" />
          ) : result.rows.length === 0 ? (
            <EmptyState>Filtrga mos foydalanuvchi topilmadi.</EmptyState>
          ) : (
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-white/10 bg-[#0c1431] text-[11px] tracking-[0.1em] text-slate-500 uppercase">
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
                  {result.rows.map((u, index) => {
                    const name = u.displayName || u.name || u.username || "Nomsiz";
                    const providers = new Set(u.accounts.map((a) => a.provider));
                    const locked = u.lockedUntil && u.lockedUntil > new Date();
                    return (
                      <tr
                        key={u.id}
                        className={`${styles.row} transition-colors hover:bg-sky-400/[0.06]`}
                        style={{ animationDelay: `${0.4 + Math.min(index, 12) * 0.05}s` }}
                      >
                        <td className="px-5 py-2.5">
                          <Link
                            href={`/super-admin/users/${u.id}`}
                            className="group flex items-center gap-3"
                          >
                            <Avatar name={name} seed={u.id} />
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
                        <td className="px-3 py-2.5 text-right font-bold text-slate-100 tabular-nums">
                          {formatInt(u.academicTokens)}
                          <span className={styles.meter} aria-hidden>
                            <i
                              style={{
                                width: `${Math.min(100, (u.academicTokens / (TOKEN_SCALE[u.plan] ?? 30)) * 100)}%`,
                              }}
                            />
                          </span>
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
                  className="rounded-lg bg-[#111a3a] px-3 py-1.5 font-bold text-slate-300 hover:text-white"
                >
                  ← Oldingi
                </Link>
              ) : (
                <span />
              )}
              <span className="text-slate-500">
                <span className={`${styles.pagerActive} rounded-lg px-2.5 py-1.5 font-bold`}>
                  {formatInt(result.page)}
                </span>{" "}
                / {formatInt(result.pageCount)}
              </span>
              {result.page < result.pageCount ? (
                <Link
                  href={`/super-admin/users${userFiltersToQuery(filters, { page: result.page + 1 })}`}
                  className="rounded-lg bg-[#111a3a] px-3 py-1.5 font-bold text-slate-300 hover:text-white"
                >
                  Keyingi →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
