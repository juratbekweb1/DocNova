import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getAdminActor } from "@/lib/admin/authz";
import { logAdminAction } from "@/lib/admin/audit";
import { MAX_CREDIT_GRANT, MAX_TOKEN_ADJUST } from "@/lib/admin/mutations";
import { getUserDetail } from "@/lib/admin/queries/users";
import { getFeatureLabel } from "@/lib/super-admin-analytics";
import { isPaidTransactionStatus } from "@/lib/billing/payment-status";
import { AdminShell } from "@/components/admin/control-center/admin-shell";
import { EmptyState, KpiCard, Panel } from "@/components/admin/control-center/panel";
import { Badge, Initials, PLAN_TONE, ROLE_TONE } from "@/components/admin/control-center/badge";
import { ConfirmSubmit } from "@/components/admin/control-center/confirm-submit";
import {
  formatDateTime,
  formatInt,
  formatUsd,
  formatUzs,
} from "@/components/admin/control-center/format";
import {
  adjustTokensAction,
  changePlanAction,
  changeRoleAction,
  grantCreditsAction,
} from "./actions";

export const dynamic = "force-dynamic";

const RESULT_MESSAGES: Record<string, { tone: "ok" | "error"; text: string }> = {
  OK: { tone: "ok", text: "O'zgarish saqlandi va audit logga yozildi." },
  FORBIDDEN: { tone: "error", text: "Bu amal faqat Super Admin uchun." },
  INVALID_INPUT: { tone: "error", text: "Kiritilgan qiymat noto'g'ri." },
  CANNOT_CHANGE_OWN_ROLE: { tone: "error", text: "O'z rolingizni o'zgartira olmaysiz." },
  LAST_SUPER_ADMIN: { tone: "error", text: "Oxirgi Super Admin'ni tushirib bo'lmaydi." },
  USER_NOT_FOUND: { tone: "error", text: "Foydalanuvchi topilmadi yoki o'chirilgan." },
  INSUFFICIENT_TOKENS: {
    tone: "error",
    text: "Tokenlar yetarli emas: balans manfiy bo'la olmaydi.",
  },
};

const ACTION_LABELS: Record<string, string> = {
  ADMIN_USER_ROLE_CHANGE: "Rol o'zgartirildi",
  ADMIN_USER_PLAN_CHANGE: "Tarif o'zgartirildi",
  ADMIN_USER_CREDIT_GRANT: "Kredit berildi",
  ADMIN_TOKEN_ADJUST: "Token tuzatildi",
  ADMIN_USER_VIEW: "Karta ko'rildi",
};

const iso = (date: Date | null | undefined) => (date ? formatDateTime(date.toISOString()) : "—");

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 text-sm">
      <dt className="text-slate-400">{label}</dt>
      <dd className="min-w-0 truncate text-right text-slate-100">{children}</dd>
    </div>
  );
}

function describeChange(metadata: unknown): string {
  if (!metadata || typeof metadata !== "object") return "";
  const m = metadata as Record<string, unknown>;
  if (typeof m.from === "string" && typeof m.to === "string") return `${m.from} → ${m.to}`;
  const from = m.from as Record<string, unknown> | undefined;
  const to = m.to as Record<string, unknown> | undefined;
  if (from?.plan && to?.plan) return `${String(from.plan)} → ${String(to.plan)}`;
  if (typeof m.credits === "number") return `+${m.credits}`;
  if (typeof m.delta === "number") {
    const delta = m.delta > 0 ? `+${m.delta}` : String(m.delta);
    return typeof m.reason === "string" ? `${delta} · ${m.reason}` : delta;
  }
  return "";
}

const inputClass =
  "rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-2 text-xs text-slate-100 [color-scheme:dark] focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400/60";

export default async function SuperAdminUserDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await getAdminActor("SUPER_ADMIN");
  if (!actor) redirect("/dashboard?error=access_denied");

  const [{ id }, query] = await Promise.all([params, searchParams]);
  const detail = await getUserDetail(id);
  if (!detail) notFound();

  // Opening someone's full record is itself a sensitive action.
  await logAdminAction({ actor, action: "ADMIN_USER_VIEW", entityType: "User", entityId: id });

  const { profile: u, ai, payments, documents, adminHistory } = detail;
  const name = u.displayName || u.name || u.username || "Nomsiz";
  const providers = [...new Set(u.accounts.map((a) => a.provider))];
  const locked = u.lockedUntil && u.lockedUntil > new Date();
  const isSelf = u.id === actor.id;
  const resultCode = typeof query.r === "string" ? query.r : "";
  const result = RESULT_MESSAGES[resultCode];

  return (
    <AdminShell active="/super-admin/users">
      <div className="flex flex-col gap-6">
        <Link href="/super-admin/users" className="text-xs text-slate-400 hover:text-slate-200">
          ← Foydalanuvchilar
        </Link>

        <header className="flex flex-wrap items-center gap-4">
          <Initials name={name} />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-slate-50">{name}</h1>
            <p className="truncate text-sm text-slate-400">{u.email ?? "email yo'q"}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone={ROLE_TONE[u.role]}>{u.role}</Badge>
            <Badge tone={PLAN_TONE[u.plan]}>{u.plan}</Badge>
            {u.isTelegramLinked && <Badge tone="cyan">Telegram</Badge>}
            {u.twoFactorEnabled && <Badge tone="emerald">2FA</Badge>}
            {locked && <Badge tone="rose">Bloklangan</Badge>}
            {u.deletedAt && <Badge tone="rose">O&apos;chirilgan</Badge>}
          </div>
        </header>

        {result && (
          <p
            role="status"
            className={`rounded-xl border px-4 py-3 text-sm ${
              result.tone === "ok"
                ? "border-emerald-400/20 bg-emerald-500/10 text-emerald-200"
                : "border-rose-400/20 bg-rose-500/10 text-rose-200"
            }`}
          >
            {result.text}
          </p>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Tarif"
            value={u.plan}
            note={u.subscriptionEndDate ? `tugaydi: ${iso(u.subscriptionEndDate)}` : "muddatsiz"}
          />
          <KpiCard label="Akademik tokenlar" value={formatInt(u.academicTokens)} />
          <KpiCard
            label="AI so'rovlari"
            value={formatInt(ai.allTime.requests)}
            note={`30 kunda ${formatInt(ai.last30Days.requests)} ta, ${formatInt(ai.last30Days.failed)} tasi xato`}
          />
          <KpiCard
            label="To'langan jami"
            value={formatUzs(payments.paidTotalUzs)}
            note={`${formatInt(payments.paidCount)} ta to'lov`}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <Panel title="Profil" className="xl:col-span-2">
            <dl className="grid grid-cols-1 divide-y divide-white/5 md:grid-cols-2 md:gap-x-8 md:divide-y-0">
              <div className="divide-y divide-white/5">
                <Field label="ID">
                  <span className="font-mono text-xs">{u.id}</span>
                </Field>
                <Field label="Username">{u.username ? `@${u.username}` : "—"}</Field>
                <Field label="Telefon">{u.phone ?? "—"}</Field>
                <Field label="Mamlakat / til">
                  {[u.country, u.language].filter(Boolean).join(" · ") || "—"}
                </Field>
                <Field label="Kirish usullari">
                  {[...providers, u.isTelegramLinked ? "telegram" : null]
                    .filter(Boolean)
                    .join(", ") || "email va parol"}
                </Field>
                <Field label="Email tasdiqlangan">{iso(u.emailVerified)}</Field>
                <Field label="Telegram">
                  {u.isTelegramLinked
                    ? u.telegramUsername
                      ? `@${u.telegramUsername}`
                      : "ulangan"
                    : "ulanmagan"}
                </Field>
              </div>
              <div className="divide-y divide-white/5">
                <Field label="Ro'yxatdan o'tgan">{iso(u.createdAt)}</Field>
                <Field label="Oxirgi kirish">{iso(u.lastLoginAt)}</Field>
                <Field label="Oxirgi faollik">{iso(u.lastSeenAt)}</Field>
                <Field label="Noto'g'ri parol urinishlari">
                  {formatInt(u.failedLoginAttempts)}
                  {locked ? ` · ${iso(u.lockedUntil)} gacha bloklangan` : ""}
                </Field>
                <Field label="To'lov holati">{u.paymentStatus ?? "—"}</Field>
                <Field label="AI hisoblagichlari">
                  {formatInt(u.aiUsageCount)} jami · {formatInt(u.dailyAiCount)} bugun
                </Field>
                <Field label="Hujjatlar">{formatInt(u._count.documents)}</Field>
              </div>
            </dl>
          </Panel>

          <Panel
            title="Boshqaruv"
            description="Har bir o'zgarish audit logga yoziladi. Rol o'zgarsa, foydalanuvchining sessiyalari adminlikni yo'qotadi."
          >
            {u.deletedAt ? (
              <EmptyState>O&apos;chirilgan hisobni o&apos;zgartirib bo&apos;lmaydi.</EmptyState>
            ) : (
              <div className="space-y-5">
                <form action={changeRoleAction} className="space-y-1.5">
                  <input type="hidden" name="id" value={u.id} />
                  <label htmlFor="role" className="block text-xs text-slate-400">
                    Rol
                  </label>
                  {isSelf ? (
                    <p className="text-xs text-slate-500">
                      O&apos;z rolingizni o&apos;zgartira olmaysiz.
                    </p>
                  ) : (
                    <div className="flex gap-2">
                      <select
                        id="role"
                        name="role"
                        defaultValue={u.role}
                        className={`${inputClass} flex-1`}
                      >
                        <option value="USER">USER</option>
                        <option value="ADMIN">ADMIN</option>
                        <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                      </select>
                      <ConfirmSubmit message={`${name} rolini o'zgartirasizmi?`}>
                        Saqlash
                      </ConfirmSubmit>
                    </div>
                  )}
                </form>

                <form action={changePlanAction} className="space-y-1.5">
                  <input type="hidden" name="id" value={u.id} />
                  <label htmlFor="plan" className="block text-xs text-slate-400">
                    Tarif (to&apos;lovsiz, admin tomonidan beriladi — 30 kun)
                  </label>
                  <div className="flex gap-2">
                    <select
                      id="plan"
                      name="plan"
                      defaultValue={u.plan}
                      className={`${inputClass} flex-1`}
                    >
                      <option value="FREE">FREE</option>
                      <option value="PRO">PRO</option>
                      <option value="PREMIUM">PREMIUM</option>
                    </select>
                    <ConfirmSubmit
                      message={`${name} tarifini o'zgartirasizmi? Bu to'lov sifatida hisoblanmaydi.`}
                    >
                      Saqlash
                    </ConfirmSubmit>
                  </div>
                </form>

                <form action={grantCreditsAction} className="space-y-1.5">
                  <input type="hidden" name="id" value={u.id} />
                  <label htmlFor="credits" className="block text-xs text-slate-400">
                    AI kredit berish (1–{MAX_CREDIT_GRANT})
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="credits"
                      type="number"
                      name="credits"
                      min={1}
                      max={MAX_CREDIT_GRANT}
                      step={1}
                      required
                      defaultValue={10}
                      className={`${inputClass} flex-1`}
                    />
                    <ConfirmSubmit message={`${name}ga AI kredit berasizmi?`}>Berish</ConfirmSubmit>
                  </div>
                </form>

                <form action={adjustTokensAction} className="space-y-1.5">
                  <input type="hidden" name="id" value={u.id} />
                  <label htmlFor="delta" className="block text-xs text-slate-400">
                    Akademik token: qo&apos;shish (+) yoki olish (−), ±{MAX_TOKEN_ADJUST} gacha
                  </label>
                  <input
                    id="delta"
                    type="number"
                    name="delta"
                    min={-MAX_TOKEN_ADJUST}
                    max={MAX_TOKEN_ADJUST}
                    step={1}
                    required
                    defaultValue={1}
                    className={`${inputClass} w-full`}
                  />
                  <label htmlFor="reason" className="sr-only">
                    Sabab
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="reason"
                      name="reason"
                      required
                      minLength={3}
                      maxLength={200}
                      placeholder="Sabab (audit logga yoziladi)"
                      className={`${inputClass} flex-1`}
                    />
                    <ConfirmSubmit
                      message={`${name} akademik tokenlarini o'zgartirasizmi? Joriy balans: ${u.academicTokens}.`}
                    >
                      Saqlash
                    </ConfirmSubmit>
                  </div>
                </form>
              </div>
            )}
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel title="To'lovlar" description="Oxirgi 15 ta, barcha holatlar">
            {payments.recent.length === 0 ? (
              <EmptyState>To&apos;lov yo&apos;q.</EmptyState>
            ) : (
              <ul className="divide-y divide-white/5">
                {payments.recent.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div>
                      <p className="text-slate-100 tabular-nums">{formatUzs(t.amount)}</p>
                      <p className="text-xs text-slate-500">
                        {t.provider.toUpperCase()} · {t.itemType ?? "—"} · {iso(t.createdAt)}
                      </p>
                    </div>
                    <Badge
                      tone={
                        isPaidTransactionStatus(t.status)
                          ? "emerald"
                          : t.status.toUpperCase() === "PENDING"
                            ? "amber"
                            : "rose"
                      }
                    >
                      {t.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="AI so'rovlari"
            description={`Oxirgi 15 ta · jami ${formatInt(ai.allTime.tokens)} token, ${formatUsd(ai.allTime.costUsd)} (taxminiy)`}
          >
            {ai.recent.length === 0 ? (
              <EmptyState>AI so&apos;rovi yo&apos;q.</EmptyState>
            ) : (
              <ul className="divide-y divide-white/5">
                {ai.recent.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate text-slate-100">{getFeatureLabel(r.feature)}</p>
                      <p className="truncate text-xs text-slate-500">
                        {r.model} · {formatInt(r.totalTokens ?? 0)} token ·{" "}
                        {formatUsd(r.estimatedCostUsd ?? 0)} · {iso(r.createdAt)}
                      </p>
                    </div>
                    <Badge tone={r.status === "SUCCESS" ? "emerald" : "rose"}>{r.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Hujjatlar" description="Oxirgi 10 ta">
            {documents.length === 0 ? (
              <EmptyState>Hujjat yo&apos;q.</EmptyState>
            ) : (
              <ul className="divide-y divide-white/5">
                {documents.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate text-slate-100">{d.title}</p>
                      <p className="text-xs text-slate-500">
                        {d.type} · {iso(d.createdAt)}
                      </p>
                    </div>
                    <Badge>{d.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Admin harakatlari tarixi"
            description="Shu foydalanuvchiga oid oxirgi 20 ta"
          >
            {adminHistory.length === 0 ? (
              <EmptyState>Hali admin harakati yo&apos;q.</EmptyState>
            ) : (
              <ul className="divide-y divide-white/5">
                {adminHistory.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate text-slate-100">
                        {ACTION_LABELS[h.action] ?? h.action}{" "}
                        <span className="text-slate-400">{describeChange(h.metadata)}</span>
                      </p>
                      <p className="truncate text-xs text-slate-500">{h.actorName}</p>
                    </div>
                    <span className="shrink-0 text-xs text-slate-500">{iso(h.createdAt)}</span>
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
