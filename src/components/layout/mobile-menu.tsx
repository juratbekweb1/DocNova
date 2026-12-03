"use client";

import * as React from "react";
import { useState } from "react";
import { Menu, LogOut, User, Shield } from "lucide-react";
import { MobileDrawer } from "./mobile-drawer";
import { NavLinks } from "./nav-links";
import { LanguageToggle } from "@/components/ui/language-toggle";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useSession, signOut } from "next-auth/react";
import { useLanguage } from "@/components/providers/language-provider";
import { isAdminRole, isSuperAdminRole } from "@/lib/roles";

export function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const { data: session } = useSession();
  const { t, lang } = useLanguage();

  return (
    <div className="flex items-center xl:hidden">
      <button
        onClick={() => setIsOpen(true)}
        className="text-foreground-secondary hover:text-foreground hover:bg-surface-elevated focus-visible:ring-primary -mr-2 rounded-md p-2 transition-colors focus-visible:ring-2 focus-visible:outline-none"
        aria-label="Open mobile menu"
        aria-expanded={isOpen}
      >
        <Menu className="h-6 w-6" />
      </button>

      <MobileDrawer isOpen={isOpen} onClose={() => setIsOpen(false)} side="right">
        <div className="flex h-full flex-col gap-6">
          <div className="border-border flex items-center justify-between border-b pb-2">
            <span className="text-foreground-secondary text-xs font-semibold tracking-wider uppercase">
              {lang === "ru" ? "Язык" : lang === "en" ? "Language" : "Til"}
            </span>
            <LanguageToggle />
          </div>

          <NavLinks
            className="w-full flex-col items-start gap-4"
            itemClassName="w-full text-base py-2 border-b border-border/10"
            onLinkClick={() => setIsOpen(false)}
          />
          <div className="mt-auto flex flex-col gap-3 pb-4">
            {session ? (
              <>
                <Link
                  href={
                    isSuperAdminRole((session.user as Record<string, unknown>)?.role)
                      ? "/super-admin"
                      : isAdminRole((session.user as Record<string, unknown>)?.role)
                        ? "/admin"
                        : "/dashboard"
                  }
                  onClick={() => setIsOpen(false)}
                  className="w-full"
                >
                  <Button variant="outline" className="w-full justify-center gap-2">
                    {isAdminRole((session.user as Record<string, unknown>)?.role) ? (
                      <Shield className="h-4 w-4" />
                    ) : (
                      <User className="h-4 w-4" />
                    )}
                    {isSuperAdminRole((session.user as Record<string, unknown>)?.role)
                      ? "Super Admin Panel"
                      : isAdminRole((session.user as Record<string, unknown>)?.role)
                        ? "Admin Panel"
                        : t.dashboard || "Dashboard"}
                  </Button>
                </Link>
                <Button
                  variant="destructive"
                  className="w-full justify-center gap-2"
                  onClick={() => {
                    setIsOpen(false);
                    signOut({ callbackUrl: "/login" });
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  {t.logout}
                </Button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setIsOpen(false)} className="w-full">
                  <Button variant="ghost" className="w-full justify-center">
                    {t.login}
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setIsOpen(false)} className="w-full">
                  <Button className="w-full justify-center">{t.getStarted}</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </MobileDrawer>
    </div>
  );
}
