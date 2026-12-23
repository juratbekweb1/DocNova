"use client";

import * as React from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";
import { MobileMenu } from "./mobile-menu";
import { ScrollHeader } from "./scroll-header";
import { Container } from "@/components/ui/container";
import { motion, AnimatePresence } from "motion/react";
import {
  Globe,
  ChevronDown,
  User,
  LogOut,
  Shield,
  ArrowRight,
  Check,
  Sun,
  Moon,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { LANGUAGE_OPTIONS, findLanguageOption } from "@/components/providers/language-options";
import { UsageIndicator } from "./usage-indicator";
import { Garland } from "@/components/holiday/garland";
import { useTheme } from "next-themes";

export function Navbar() {
  const { data: session } = useSession();
  const { lang, uzScript, setLang, t } = useLanguage();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [langDropdownOpen, setLangDropdownOpen] = React.useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = React.useState(false);
  const langDropdownRef = React.useRef<HTMLDivElement>(null);
  const userDropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (langDropdownRef.current && !langDropdownRef.current.contains(event.target as Node)) {
        setLangDropdownOpen(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setUserDropdownOpen(false);
    await signOut({ callbackUrl: "/login", redirect: true });
  };

  const currentLang = findLanguageOption(lang, uzScript);
  const isDark = mounted ? resolvedTheme === "dark" || theme === "dark" : true;

  return (
    <ScrollHeader>
      <Container
        size="full"
        className="flex h-16 max-w-[1536px] items-center justify-between gap-2 px-3 sm:px-6 md:h-20 lg:px-8 xl:gap-4"
      >
        {/* Left: Logo */}
        <div className="flex shrink-0 items-center">
          <Logo />
        </div>

        {/* Center: Desktop Navigation */}
        <div className="hidden min-w-0 flex-1 items-center justify-center px-2 xl:flex">
          <NavLinks />
        </div>

        {/* Right: Actions, Theme Switch & Mobile Menu Toggle */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {/* Theme Switch Pill (Responsive for BOTH Mobile & Desktop) */}
          <button
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="text-foreground-secondary hover:text-foreground hover:bg-surface-elevated flex h-9 w-9 items-center justify-center rounded-full transition-colors"
            aria-label="Mavzuni almashtirish (Kun / Tun)"
            title={isDark ? "Yorug' (Light) rejimga o'tish" : "Qorong'i (Dark) rejimga o'tish"}
          >
            {isDark ? (
              <Sun className="h-[1.05rem] w-[1.05rem]" strokeWidth={1.6} />
            ) : (
              <Moon className="h-[1.05rem] w-[1.05rem]" strokeWidth={1.6} />
            )}
          </button>

          {/* Language Selector (Visible to all) */}
          <div className="relative hidden lg:block" ref={langDropdownRef}>
            <button
              type="button"
              onClick={() => setLangDropdownOpen(!langDropdownOpen)}
              className="text-foreground-secondary hover:text-foreground hover:bg-surface-elevated flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors"
              aria-label="Tilni tanlash"
            >
              <Globe className="h-4 w-4 shrink-0" strokeWidth={1.6} />
              <span className="font-mono tracking-[0.12em] uppercase">{currentLang.code}</span>
              <ChevronDown
                className={`h-3 w-3 shrink-0 text-slate-400 transition-transform duration-200 ${
                  langDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence>
              {langDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  data-uz-keep
                  className="border-border bg-surface absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border p-1.5 shadow-lg"
                >
                  {LANGUAGE_OPTIONS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        setLang(l.lang, l.uzScript);
                        setLangDropdownOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors ${
                        currentLang.id === l.id
                          ? "bg-surface-elevated text-foreground font-medium"
                          : "text-foreground-secondary hover:bg-surface-elevated hover:text-foreground"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-foreground-muted w-5 font-mono text-[10px] tracking-wider uppercase">
                          {l.code}
                        </span>
                        <span lang={l.labelLang}>{l.label}</span>
                        {l.badge && (
                          <span className="bg-gilt/15 text-gilt rounded-md px-1.5 py-0.5 text-[9px] font-medium">
                            {l.badge}
                          </span>
                        )}
                      </div>
                      {currentLang.id === l.id && <Check className="text-gilt h-3.5 w-3.5" />}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {session ? (
            <>
              <div className="hidden shrink-0 lg:block">
                <UsageIndicator />
              </div>
              {/* User Menu / Kabinetim */}
              <div className="relative hidden shrink-0 lg:block" ref={userDropdownRef}>
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="group bg-ink text-ink-foreground dark:bg-foreground dark:text-background relative flex h-10 items-center gap-2.5 rounded-full pr-4 pl-1.5 text-[13px] font-medium shadow-sm transition-[box-shadow,background-color] hover:shadow-md"
                >
                  <div className="bg-gilt text-ink flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold uppercase">
                    {session.user?.name?.[0] || "U"}
                  </div>
                  <span className="max-w-[85px] truncate font-medium xl:max-w-[110px]">
                    Kabinetim
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>

                <AnimatePresence>
                  {userDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="border-border bg-surface absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border shadow-lg"
                    >
                      <div className="border-border border-b px-4 py-3.5">
                        <p className="text-foreground truncate text-sm font-medium">
                          {session.user?.name}
                        </p>
                        <p className="text-foreground-muted truncate text-xs">
                          {session.user?.email}
                        </p>
                      </div>
                      <div className="py-2">
                        {((session.user as Record<string, unknown>)?.role === "SUPER_ADMIN" ||
                          (session.user as Record<string, unknown>)?.role === "ADMIN") && (
                          <Link
                            href={
                              (session.user as Record<string, unknown>)?.role === "SUPER_ADMIN"
                                ? "/super-admin"
                                : "/admin"
                            }
                            className="text-foreground hover:bg-surface-elevated mx-1.5 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors"
                            onClick={() => setUserDropdownOpen(false)}
                          >
                            <Shield className="h-4 w-4 shrink-0" />
                            <span>
                              {(session.user as Record<string, unknown>)?.role === "SUPER_ADMIN"
                                ? "Super Admin Panel"
                                : "Admin Panel"}
                            </span>
                          </Link>
                        )}
                        <Link
                          href="/dashboard"
                          className="text-foreground-secondary hover:bg-surface-elevated hover:text-foreground mx-1.5 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors"
                          onClick={() => setUserDropdownOpen(false)}
                        >
                          <User className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                          <span>Dashboard</span>
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="text-error hover:bg-error/10 mx-1.5 flex w-[calc(100%-0.75rem)] items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>{t.logout}</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-3 lg:flex">
              <Link
                href="/login"
                className="group bg-ink text-ink-foreground dark:bg-foreground dark:text-background relative flex h-10 items-center gap-2 rounded-full px-5 text-[13px] font-medium shadow-sm transition-[box-shadow,background-color] hover:shadow-md"
              >
                <span>Kabinetim</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          )}

          <MobileMenu />
        </div>
      </Container>
      <Garland />
    </ScrollHeader>
  );
}
