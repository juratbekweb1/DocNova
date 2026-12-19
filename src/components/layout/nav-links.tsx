"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { mainNavConfig } from "@/config/navigation";
import { useLanguage } from "@/components/providers/language-provider";
import {
  Home,
  LayoutGrid,
  GraduationCap,
  Gem,
  HelpCircle,
  ImagePlus,
  MessageSquareText,
} from "lucide-react";

interface NavLinksProps {
  className?: string;
  itemClassName?: string;
  onLinkClick?: () => void;
}

const navIcons: Record<string, React.ElementType> = {
  home: Home,
  services: LayoutGrid,
  students: GraduationCap,
  imageTopics: ImagePlus,
  aiChat: MessageSquareText,
  pricing: Gem,
  help: HelpCircle,
};

export function NavLinks({ className, itemClassName, onLinkClick }: NavLinksProps) {
  const pathname = usePathname();
  const { t } = useLanguage();

  const getNavTitle = (href: string, defaultTitle: string) => {
    const safeT = t as unknown as Record<string, string>;
    switch (href) {
      case "/":
        return safeT.navHome || defaultTitle;
      case "/tools":
        return safeT.navServices || defaultTitle;
      case "/academic/referat?mode=image":
        return safeT.navImage || defaultTitle;
      case "/ai-chat":
        return t.navAiChat || defaultTitle;
      case "/academic":
      case "/coursework":
        return t.navStudents || defaultTitle;
      case "/pricing":
        return t.navPricing || defaultTitle;
      case "/#faq":
      case "/help":
        return safeT.navHelp || t.navFAQ || defaultTitle;
      default:
        return defaultTitle;
    }
  };

  return (
    <nav className={cn("flex items-center gap-0.5", className)}>
      {mainNavConfig.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href) && item.href !== "/#faq";
        const IconComponent = item.key ? navIcons[item.key] : null;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onLinkClick}
            className={cn(
              "group relative flex items-center gap-2.5 rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 xl:px-1.5 2xl:px-3.5",
              isActive ? "text-foreground" : "text-foreground-secondary hover:text-foreground",
              itemClassName
            )}
          >
            {IconComponent && (
              <IconComponent
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors xl:hidden",
                  isActive ? "text-gilt" : "text-foreground-muted group-hover:text-foreground"
                )}
              />
            )}
            <span>{getNavTitle(item.href, item.title)}</span>
            {isActive && (
              <span
                aria-hidden="true"
                className="bg-gilt absolute bottom-0 left-1/2 hidden h-1 w-1 -translate-x-1/2 rounded-full xl:block"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
