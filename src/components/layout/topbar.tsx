"use client";

import * as React from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Search,
  LogOut,
  Settings,
  User as UserIcon,
  HelpCircle,
  PlusCircle,
  ChevronRight,
  Menu,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useLanguage } from "@/components/providers/language-provider";
import { useUzText } from "@/hooks/use-uz-text";

interface TopbarProps {
  onOpenMobileMenu?: () => void;
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const { t } = useLanguage();
  const tx = useUzText();

  // Generate breadcrumb from pathname
  const paths = pathname.split("/").filter((p) => p !== "");
  const pageTitle = pathname.startsWith("/dashboard/settings")
    ? tx("Sozlamalar", "Settings")
    : /^\/dashboard\/documents(\/|$)/.test(pathname) && !pathname.endsWith("/new")
      ? t.sidebarSaved || "Mening ishlarim"
      : paths.length > 1
        ? paths[paths.length - 1].replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
        : pathname.startsWith("/admin")
          ? t.adminPanelTitle || "Admin Panel"
          : t.sidebarDashboard || "Boshqaruv paneli";

  return (
    <header className="bg-background/95 md:bg-background/85 sticky top-0 z-40 flex h-16 items-center justify-between px-4 shadow-[inset_0_-1px_0_var(--hairline)] md:px-8 md:backdrop-blur-md">
      <div className="text-foreground-secondary flex items-center gap-3 text-sm">
        <button
          onClick={onOpenMobileMenu}
          className="text-foreground-secondary hover:text-foreground hover:bg-border/50 -ml-1.5 rounded-md p-1.5 transition-colors md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="hidden items-center gap-2 sm:flex">
          <span className="text-foreground-muted">DocNova</span>
          <ChevronRight className="text-foreground-muted/60 h-3.5 w-3.5" />
          <span className="text-foreground font-medium">{pageTitle}</span>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-end space-x-4">
        <div className="relative hidden w-full max-w-[280px] md:block">
          <Search className="text-foreground-muted absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
          <Input
            type="search"
            placeholder={t.topbarSearch || "Hujjatlarni qidirish..."}
            className="bg-surface-elevated text-foreground placeholder:text-foreground-muted focus-visible:bg-surface focus-visible:ring-ring/25 h-9 w-full rounded-full border-transparent pl-9 text-sm shadow-none transition-all focus-visible:ring-4"
          />
        </div>

        {pathname.startsWith("/dashboard") && (
          <Link
            href="/dashboard/documents/new"
            className="bg-ink text-ink-foreground dark:bg-foreground dark:text-background hidden h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium shadow-sm transition-shadow hover:shadow-md sm:flex"
          >
            <PlusCircle className="h-4 w-4" />
            {t.topbarNewDoc || "Yangi hujjat"}
          </Link>
        )}

        <ThemeToggle />
        <LanguageToggle />

        <button className="text-foreground-muted hover:bg-surface-elevated hover:text-foreground relative rounded-full p-2 transition-colors focus:outline-none">
          <Bell className="h-4 w-4" />
          <span className="bg-gilt absolute top-2 right-2 h-1.5 w-1.5 rounded-full" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="focus-visible:ring-ring flex items-center gap-2 rounded-full p-0.5 transition-transform outline-none hover:scale-105 focus-visible:ring-2">
              <Avatar className="h-8 w-8 shadow-sm">
                <AvatarImage
                  src={session?.user?.avatar || session?.user?.image || ""}
                  alt={session?.user?.name || ""}
                />
                <AvatarFallback className="bg-gilt text-ink text-xs font-semibold">
                  {session?.user?.name?.charAt(0)?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="bg-surface border-border text-foreground w-56 rounded-2xl shadow-lg"
            align="end"
            forceMount
          >
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-foreground text-sm leading-none font-medium">
                  {session?.user?.name || "Foydalanuvchi"}
                </p>
                <p className="text-foreground-secondary text-xs leading-none">
                  {session?.user?.email}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-border" />
            <DropdownMenuGroup>
              <Link href="/dashboard/settings/profile">
                <DropdownMenuItem className="focus:bg-surface-elevated focus:text-foreground cursor-pointer">
                  <UserIcon className="mr-2 h-4 w-4" />
                  <span>{t.topbarProfile || "Profil"}</span>
                </DropdownMenuItem>
              </Link>
              <Link href="/dashboard/settings/account">
                <DropdownMenuItem className="focus:bg-surface-elevated focus:text-foreground cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>{t.topbarSettings || "Sozlamalar"}</span>
                </DropdownMenuItem>
              </Link>
              <DropdownMenuItem className="focus:bg-surface-elevated focus:text-foreground cursor-pointer">
                <HelpCircle className="mr-2 h-4 w-4" />
                <span>{t.topbarHelp || "Yordam"}</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="bg-border" />
            <DropdownMenuItem
              className="text-error focus:bg-error/10 focus:text-error cursor-pointer"
              onClick={() => signOut({ callbackUrl: "/login" })}
            >
              <LogOut className="mr-2 h-4 w-4" />
              <span>{t.topbarLogout || "Tizimdan chiqish"}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
