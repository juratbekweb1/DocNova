import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Clock, Zap } from "lucide-react";

interface ToolCardProps {
  title: string;
  description: string;
  icon: React.ElementType;
  href: string;
  estimatedTime?: string;
  badge?: string;
  badgeColor?: string;
  className?: string;
  ctaText?: string;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
}

export function ToolCard({
  title,
  description,
  icon: Icon,
  href,
  estimatedTime = "~2 min",
  badge,
  badgeColor = "text-primary bg-primary/10 border-primary/20",
  className,
  ctaText = "Boshlash",
  isFavorite,
  onToggleFavorite,
}: ToolCardProps) {
  return (
    <Link href={href} className={cn("group block h-full", className)}>
      <div className="bg-surface border-border hover:border-primary relative flex h-full flex-col overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1.5">
        <div className="from-primary/0 group-hover:from-primary/20 group-hover:via-primary/5 pointer-events-none absolute inset-0 bg-gradient-to-br via-transparent to-transparent transition-colors duration-500" />

        <div className="relative z-10 flex h-full flex-col">
          <div className="mb-4 flex items-start justify-between">
            <div className="bg-surface-elevated border-border group-hover:border-primary/30 group-hover:bg-primary/10 flex h-12 w-12 items-center justify-center rounded-xl border transition-colors duration-300">
              <Icon className="text-foreground-secondary group-hover:text-primary h-6 w-6 transition-colors duration-300" />
            </div>
            <div className="z-20 flex items-center gap-2">
              {badge && (
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase",
                    badgeColor
                  )}
                >
                  {badge}
                </span>
              )}
              {onToggleFavorite && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    onToggleFavorite();
                  }}
                  className={cn(
                    "hover:bg-surface-elevated rounded-md p-1.5 transition-colors",
                    isFavorite ? "text-amber-500" : "text-foreground-muted hover:text-amber-500"
                  )}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill={isFavorite ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-foreground group-hover:text-primary mb-2 text-lg font-bold transition-colors duration-300">
              {title}
            </h3>
            <p className="text-foreground-secondary line-clamp-2 text-sm leading-relaxed font-medium">
              {description}
            </p>
          </div>

          <div className="border-border mt-auto flex items-center justify-between border-t pt-4">
            <div className="text-foreground-muted flex items-center gap-1.5 text-xs font-medium">
              <Clock className="h-3.5 w-3.5" />
              Tayyor bo&apos;lish vaqti: {estimatedTime}
            </div>
            <button className="bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors">
              {ctaText}
              <Zap className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}
