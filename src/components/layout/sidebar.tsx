"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion } from "motion/react";
import {
  FileText,
  LayoutDashboard,
  Settings,
  FolderOpen,
  PlusCircle,
  Wand2,
  HelpCircle,
  Users,
  Tag,
  CreditCard,
  LogOut,
  ShieldAlert,
  Search,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LogoMark } from "@/components/layout/logo";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/providers/language-provider";
import { useSubscription } from "@/components/providers/subscription-provider";

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { t } = useLanguage();
  const { features } = useSubscription();

  const userRole = (session?.user as Record<string, unknown> | undefined)?.role as
    string | undefined;
  const isSuperOrAdmin =
    userRole === "SUPER_ADMIN" || userRole === "ADMIN" || Boolean(features?.unlimited);

  const userNavigation = [
    { name: t.sidebarDashboard || "Boshqaruv paneli", href: "/dashboard", icon: LayoutDashboard },
    ...(isSuperOrAdmin
      ? [
          {
            name: userRole === "SUPER_ADMIN" ? "Super Admin Markazi" : "Admin Markazi",
            href: userRole === "SUPER_ADMIN" ? "/super-admin" : "/admin",
            icon: ShieldAlert,
          },
        ]
      : []),
    { name: t.sidebarSaved || "Mening ishlarim", href: "/dashboard/documents", icon: FolderOpen },
    {
      name: t.sidebarStudents || t.sidebarCoursework || "Talabalar uchun",
      href: "/academic",
      icon: GraduationCap,
    },
    { name: t.sidebarDocuments || "Hujjatlar", href: "/documents", icon: FileText },
    { name: t.sidebarAts || "ATS Tahlili", href: "/dashboard/ats-analyzer", icon: Search },
    { name: t.sidebarRefinement || "Tahrirlash", href: "/refinement", icon: Wand2 },
  ];

  const adminNavigation = [
    { name: "Monitoring & Boshqaruv", href: "/super-admin", icon: LayoutDashboard },
    { name: "AI Tokenlar & Xarajatlar", href: "/admin/ai-analytics", icon: Sparkles },
    { name: "Foydalanuvchilar (CRM)", href: "/admin/users", icon: Users },
    { name: "Tariflar va Narxlar", href: "/admin/pricing", icon: CreditCard },
    { name: "Promo Kodlar", href: "/admin/promo", icon: Tag },
    { name: "Yaratilgan Hujjatlar", href: "/admin/resumes", icon: FileText },
    { name: "Tizim Sozlamalari", href: "/admin/settings", icon: Settings },
  ];

  const superAdminNavigation = adminNavigation;

  let topNavigation = userNavigation;
  let title = "DocNova";

  if (pathname.startsWith("/super-admin")) {
    topNavigation = superAdminNavigation;
    title = t.superAdminTitle || "Super Admin";
  } else if (pathname.startsWith("/admin")) {
    topNavigation = adminNavigation;
    title = t.adminPanelTitle || "Admin Panel";
  }

  const isDashboardRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/help") ||
    pathname === "/academic" ||
    pathname === "/coursework" ||
    pathname === "/documents" ||
    pathname === "/refinement";

  const bottomNavigation = isDashboardRoute
    ? [
        {
          name: t.sidebarSettings || "Settings & Profile",
          href: "/dashboard/settings/profile",
          icon: Settings,
        },
        { name: t.sidebarHelp || "Help & Support", href: "/help", icon: HelpCircle },
      ]
    : [{ name: t.adminExitDashboard || "Exit to Dashboard", href: "/dashboard", icon: LogOut }];

  return (
    <div className="bg-surface-sunken/60 text-foreground-secondary flex h-full w-64 flex-col shadow-[inset_-1px_0_0_var(--hairline)]">
      <div className="mt-2 flex h-14 items-center px-6">
        <Link
          href="/"
          className="text-foreground flex items-center gap-2.5 text-[1.0625rem] font-semibold"
        >
          <div className="bg-ink text-ink-foreground dark:bg-foreground dark:text-background flex h-8 w-8 items-center justify-center rounded-[0.65rem] shadow-sm">
            <LogoMark className="h-6 w-6" />
          </div>
          <span className="tracking-[-0.02em]">{title}</span>
        </Link>
      </div>

      {isDashboardRoute && (
        <div className="mt-8 px-4">
          <Link href="/dashboard/documents/new">
            <button className="bg-ink text-ink-foreground dark:bg-foreground dark:text-background flex h-10 w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-medium shadow-sm transition-shadow hover:shadow-md active:translate-y-px">
              <PlusCircle className="h-4 w-4" />
              {t.topbarNewDoc || "Yangi hujjat"}
            </button>
          </Link>
        </div>
      )}

      <div className="flex-1 overflow-auto py-6">
        <nav className="grid items-start gap-1 px-3">
          {topNavigation.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                item.href !== "/admin" &&
                item.href !== "/super-admin" &&
                pathname.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "group hover:text-foreground relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] transition-colors",
                  isActive
                    ? "text-foreground font-medium"
                    : "text-foreground-secondary hover:bg-surface-elevated/70"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="bg-surface ring-hairline absolute inset-0 rounded-xl shadow-sm ring-1"
                    initial={false}
                    transition={{
                      type: "spring",
                      stiffness: 350,
                      damping: 30,
                    }}
                  />
                )}
                <item.icon
                  className={cn(
                    "relative z-10 h-4 w-4",
                    isActive
                      ? "text-gilt"
                      : "text-foreground-muted group-hover:text-foreground-secondary"
                  )}
                />
                <span className="relative z-10">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto px-3 pb-4">
        <nav className="grid items-start gap-1">
          {bottomNavigation.map((item) => {
            const isActive = pathname.startsWith(item.href) && item.href !== "/dashboard";
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "group hover:text-foreground relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] transition-colors",
                  isActive
                    ? "text-foreground font-medium"
                    : "text-foreground-secondary hover:bg-surface-elevated/70"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="bg-surface ring-hairline absolute inset-0 rounded-xl shadow-sm ring-1"
                    initial={false}
                    transition={{
                      type: "spring",
                      stiffness: 350,
                      damping: 30,
                    }}
                  />
                )}
                <item.icon
                  className={cn(
                    "relative z-10 h-4 w-4",
                    isActive
                      ? "text-gilt"
                      : "text-foreground-muted group-hover:text-foreground-secondary"
                  )}
                />
                <span className="relative z-10">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-4 flex items-center gap-3 px-3 pt-4 shadow-[inset_0_1px_0_var(--hairline)]">
          <Avatar className="h-8 w-8 rounded-full shadow-sm">
            <AvatarImage
              src={session?.user?.avatar || session?.user?.image || ""}
              alt={session?.user?.name || ""}
            />
            <AvatarFallback className="bg-gilt text-ink rounded-full text-xs font-semibold">
              {session?.user?.name?.charAt(0)?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col truncate">
            <span className="text-foreground truncate text-sm font-medium">
              {session?.user?.name || "User"}
            </span>
            <span className="text-foreground-muted truncate text-xs">{session?.user?.email}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
