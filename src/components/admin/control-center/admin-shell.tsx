import Link from "next/link";
import type { ReactNode } from "react";
import {
  BarChart3,
  Bot,
  Coins,
  CreditCard,
  History,
  LayoutDashboard,
  Tag,
  Users,
  Wallet,
} from "lucide-react";

import styles from "./admin-3d.module.css";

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

/** Dark control-center frame: sidebar on desktop, a scrollable tab row on small screens. */
export function AdminShell({ active, children }: { active: string; children: ReactNode }) {
  return (
    <div className={`${styles.shell} font-sans text-slate-200`}>
      <div className={styles.grid} aria-hidden />
      <div className="mx-auto flex max-w-[1440px]">
        <aside
          className={`${styles.aside} sticky top-0 hidden h-screen w-64 shrink-0 flex-col px-4 py-6 lg:flex`}
        >
          <Link href="/super-admin" className="mb-6 flex items-center gap-2.5 px-2">
            <span
              className={`${styles.gem} flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-300 to-blue-600 text-white`}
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
          <nav aria-label="Admin bo'limlari" className="overflow-y-auto">
            {GROUPS.map((group) => (
              <div key={group} className="mb-2">
                <p className="px-2.5 pt-3 pb-2 text-[11px] font-extrabold tracking-[0.16em] text-[#56628a] uppercase">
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
                            ? styles.navActive
                            : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${selected ? "text-sky-300" : ""}`} aria-hidden />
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
            className="flex gap-1 overflow-x-auto border-b border-white/5 px-4 py-3 lg:hidden"
          >
            {NAV.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={href === active ? "page" : undefined}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs ${
                  href === active ? "bg-blue-500/20 text-cyan-200" : "text-slate-400"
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
