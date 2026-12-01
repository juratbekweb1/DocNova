"use client";

import * as React from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

import { usePathname } from "next/navigation";

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const pathname = usePathname();
  const [prevPathname, setPrevPathname] = React.useState(pathname);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setIsMobileMenuOpen(false);
  }

  return (
    <div className="bg-background relative flex h-dvh w-full flex-col overflow-hidden">
      {/* Single nova light behind the workspace */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_55%_60%_at_60%_-20%,oklch(0.585_0.18_268/0.07),transparent_70%)] dark:bg-[radial-gradient(ellipse_55%_60%_at_60%_-20%,oklch(0.585_0.18_268/0.16),transparent_70%)]"
      />

      {/* Content layer */}
      <div className="relative z-10 flex min-h-0 w-full flex-1">
        {/* Desktop Sidebar */}
        <div className="hidden h-full shrink-0 md:flex">
          <Sidebar />
        </div>

        {/* Mobile Sidebar Overlay */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              className="bg-ink/50 fixed inset-0 backdrop-blur-sm transition-opacity"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="animate-in slide-in-from-left relative z-50 flex h-full w-64 flex-col overflow-hidden shadow-2xl duration-300">
              <Sidebar />
            </div>
          </div>
        )}

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <Topbar onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />
          <main className="flex-1 overflow-y-auto">{children}</main>
        </div>
      </div>
    </div>
  );
}
