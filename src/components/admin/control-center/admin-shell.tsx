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

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard };

/** Only modules that exist. Future modules are added here as they ship, never as placeholders. */
const NAV: NavItem[] = [
  { href: "/super-admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/super-admin/users", label: "Foydalanuvchilar", icon: Users },
  { href: "/super-admin/finance", label: "Moliya", icon: Wallet },
  { href: "/super-admin/tokens", label: "Tokenlar", icon: Coins },
  { href: "/admin/ai-analytics", label: "AI tahlili", icon: Bot },
  { href: "/admin/pricing", label: "Tariflar", icon: CreditCard },
  { href: "/admin/promo", label: "Promo kodlar", icon: Tag },
  { href: "/super-admin/legacy", label: "Eski hisobot", icon: History },
];

/** Dark control-center frame: sidebar on desktop, a scrollable tab row on small screens. */
export function AdminShell({ active, children }: { active: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#070b18] [background-image:radial-gradient(60rem_30rem_at_80%_-10%,rgba(37,125,224,0.18),transparent),radial-gradient(40rem_24rem_at_0%_0%,rgba(34,211,238,0.08),transparent)] font-sans text-slate-200">
      <div className="mx-auto flex max-w-[1440px]">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-white/5 px-4 py-6 lg:flex">
          <Link href="/super-admin" className="mb-8 flex items-center gap-2 px-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 text-slate-950">
              <BarChart3 className="h-4 w-4" aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-50">DocNova</span>
              <span className="block text-[11px] text-slate-500">Control Center</span>
            </span>
          </Link>
          <nav aria-label="Admin bo'limlari" className="space-y-1">
            {NAV.map(({ href, label, icon: Icon }) => {
              const selected = href === active;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={selected ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                    selected
                      ? "bg-blue-500/15 text-cyan-200 shadow-[inset_2px_0_0_#22d3ee]"
                      : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {label}
                </Link>
              );
            })}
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
