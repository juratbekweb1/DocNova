import Link from "next/link";
import type { ReactNode } from "react";
import {
  BarChart3,
  Bot,
  Coins,
  CreditCard,
  FileText,
  History,
  LayoutDashboard,
  Tag,
  Users,
  Wallet,
} from "lucide-react";

import styles3d from "./admin-3d.module.css";
import glass from "./glass.module.css";

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard; group: string };

/** Only modules that exist. Future modules are added here as they ship, never as placeholders. */
const NAV: NavItem[] = [
  { href: "/super-admin", label: "Dashboard", icon: LayoutDashboard, group: "Umumiy" },
  { href: "/super-admin/ai", label: "AI tahlili", icon: Bot, group: "Umumiy" },
  {
    href: "/super-admin/users",
    label: "Foydalanuvchilar",
    icon: Users,
    group: "Ma'lumotlar bazasi",
  },
  { href: "/super-admin/finance", label: "Moliya", icon: Wallet, group: "Ma'lumotlar bazasi" },
  { href: "/super-admin/tokens", label: "Tokenlar", icon: Coins, group: "Ma'lumotlar bazasi" },
  { href: "/admin/pricing", label: "Tariflar", icon: CreditCard, group: "Sozlamalar" },
  { href: "/admin/promo", label: "Promo kodlar", icon: Tag, group: "Sozlamalar" },
  { href: "/super-admin/legacy", label: "Eski hisobot", icon: History, group: "Sozlamalar" },
];

const GROUPS = [...new Set(NAV.map((item) => item.group))];

/**
 * Dark control-center frame: sidebar on desktop, a scrollable tab row on small screens.
 * "3d" is the moving-grid look most pages use; "glass" is the landing page's night sky with
 * frosted glass, used by the dashboard.
 */
export function AdminShell({
  active,
  children,
  variant = "3d",
}: {
  active: string;
  children: ReactNode;
  variant?: "3d" | "glass";
}) {
  const isGlass = variant === "glass";

  return (
    <div className={`${isGlass ? glass.sky : styles3d.shell} font-sans text-slate-200`}>
      {isGlass ? (
        <>
          <div className={glass.stars} aria-hidden />
          <div className={`${glass.orbit} ${glass.orbitA}`} aria-hidden>
            <span className={glass.comet} />
          </div>
          <div className={`${glass.orbit} ${glass.orbitB}`} aria-hidden />
        </>
      ) : (
        <div className={styles3d.grid} aria-hidden />
      )}
      <div className="mx-auto flex max-w-[1440px]">
        <aside
          className={`${isGlass ? glass.aside : styles3d.aside} sticky top-0 hidden h-screen w-64 shrink-0 flex-col px-4 py-6 lg:flex`}
        >
          {isGlass ? (
            <Link href="/super-admin" className="mb-6 flex items-center gap-3 px-2">
              <span
                className={`${glass.mark} flex h-[38px] w-[38px] items-center justify-center rounded-[11px]`}
              >
                <FileText className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />
              </span>
              <span>
                <span className="block text-xl font-bold tracking-tight text-slate-50">
                  Doc
                  <span className="font-[family-name:var(--font-instrument-serif)] font-normal italic">
                    Nova
                  </span>
                </span>
                <span
                  className={`${glass.mono} block text-[10.5px] font-semibold tracking-[0.2em] text-[#e9b85c]`}
                >
                  ADMIN
                </span>
              </span>
            </Link>
          ) : (
            <Link href="/super-admin" className="mb-6 flex items-center gap-2.5 px-2">
              <span
                className={`${styles3d.gem} flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-300 to-blue-600 text-white`}
              >
                <BarChart3 className="h-4 w-4" aria-hidden />
              </span>
              <span>
                <span className="block text-[15px] font-black text-slate-50">
                  Doc<span className="text-sky-400">Nova</span> Admin
                </span>
                <span className="block text-[11px] text-slate-500">Control Center</span>
              </span>
            </Link>
          )}
          <nav aria-label="Admin bo'limlari" className="overflow-y-auto">
            {GROUPS.map((group) => (
              <div key={group} className="mb-2">
                <p
                  className={
                    isGlass
                      ? `${glass.mono} px-2.5 pt-3 pb-2 text-[10.5px] tracking-[0.22em] text-[#5f6685] uppercase`
                      : "px-2.5 pt-3 pb-2 text-[11px] font-extrabold tracking-[0.16em] text-[#56628a] uppercase"
                  }
                >
                  {group}
                </p>
                <div className="space-y-1">
                  {NAV.filter((item) => item.group === group).map(({ href, label, icon: Icon }) => {
                    const selected = href === active;
                    return (
                      <Link
                        key={href}
                        href={href}
                        aria-current={selected ? "page" : undefined}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                          selected
                            ? isGlass
                              ? glass.navActive
                              : styles3d.navActive
                            : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 ${
                            selected ? (isGlass ? "text-[#e9b85c]" : "text-sky-300") : ""
                          }`}
                          aria-hidden
                        />
                        {label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
          <Link
            href="/dashboard"
            className="mt-auto px-3 text-xs text-slate-500 hover:text-slate-300"
          >
            ← Saytga qaytish
          </Link>
        </aside>

        <div className="min-w-0 flex-1">
          <nav
            aria-label="Admin bo'limlari"
            className={`flex gap-1 overflow-x-auto px-4 py-3 lg:hidden ${
              isGlass
                ? "border-b border-white/10 bg-[#0a0c1ecc] backdrop-blur-xl"
                : "border-b border-white/5"
            }`}
          >
            {NAV.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={href === active ? "page" : undefined}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs ${
                  href === active
                    ? isGlass
                      ? "bg-[#f1ede4] font-semibold text-[#12142a]"
                      : "bg-blue-500/20 text-cyan-200"
                    : "text-slate-400"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
