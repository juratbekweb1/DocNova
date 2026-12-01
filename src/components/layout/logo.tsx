"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  className?: string;
  iconClassName?: string;
  textClassName?: string;
  showText?: boolean;
}

/**
 * DocNova mark: a page with a folded corner, and a nova star rising
 * out of the fold. Ink tile in light mode, paper tile in dark mode.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Page */}
      <path
        d="M9 6.5C9 5.67 9.67 5 10.5 5H18.5L23 9.5V25.5C23 26.33 22.33 27 21.5 27H10.5C9.67 27 9 26.33 9 25.5V6.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Fold */}
      <path d="M18.5 5V9.5H23" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      {/* Lines of text */}
      <path
        d="M12.5 15H19.5M12.5 18.5H19.5M12.5 22H16.5"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Nova */}
      <path
        className="text-gilt"
        fill="currentColor"
        d="M24 1.5C24.3 4.6 25.9 6.2 29 6.5C25.9 6.8 24.3 8.4 24 11.5C23.7 8.4 22.1 6.8 19 6.5C22.1 6.2 23.7 4.6 24 1.5Z"
      />
    </svg>
  );
}

export function Logo({
  className,
  iconClassName,
  textClassName,
  showText = true,
  ...props
}: LogoProps) {
  return (
    <Link
      href="/"
      className={cn(
        "group focus-visible:ring-ring focus-visible:ring-offset-background flex items-center gap-2.5 rounded-lg focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
        className
      )}
      aria-label="DocNova Home"
      {...props}
    >
      <div className="relative">
        {/* Soft gilt halo (desktop only to avoid a Gaussian blur pass in the fixed mobile header) */}
        <div className="bg-gilt/40 pointer-events-none absolute -top-1 -right-1 hidden h-4 w-4 rounded-full opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-100 md:block" />

        <div className="bg-ink text-ink-foreground dark:bg-foreground dark:text-background relative flex h-10 w-10 items-center justify-center rounded-[0.8rem] shadow-sm ring-1 ring-white/10 transition-transform duration-300 ease-out md:group-hover:-rotate-3">
          <LogoMark className={cn("h-7 w-7", iconClassName)} />
        </div>
      </div>
      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              "text-foreground text-[1.375rem] font-semibold tracking-[-0.03em]",
              textClassName
            )}
          >
            Doc
            <span className="font-display text-[1.5rem] font-normal tracking-[-0.01em] italic">
              Nova
            </span>
          </span>
          {props["aria-label"] === "DocNova Home" && (
            <span className="text-foreground-muted mt-1 hidden font-mono text-[0.5625rem] tracking-[0.2em] uppercase sm:block">
              Akademik AI
            </span>
          )}
        </div>
      )}
    </Link>
  );
}
