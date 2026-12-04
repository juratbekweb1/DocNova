"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";

import { cn } from "@/lib/utils";

interface SettingsNavProps extends React.HTMLAttributes<HTMLElement> {
  items: {
    href: string;
    title: string;
  }[];
}

export function SettingsNav({ className, items, ...props }: SettingsNavProps) {
  const pathname = usePathname();

  return (
    <nav
      className={cn(
        "scrollbar-hide flex space-x-2 overflow-x-auto pb-2 lg:flex-col lg:space-y-1 lg:space-x-0 lg:pb-0",
        className
      )}
      {...props}
    >
      {items.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "relative flex items-center rounded-xl px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors",
              isActive ? "text-cyan-400" : "text-slate-400 hover:bg-white/5 hover:text-white"
            )}
          >
            {isActive && (
              <motion.div
                layoutId="settings-active"
                className="absolute inset-0 rounded-xl border border-cyan-500/20 bg-cyan-500/10"
                initial={false}
                transition={{
                  type: "spring",
                  stiffness: 350,
                  damping: 30,
                }}
              />
            )}
            <span className="relative z-10">{item.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}
