"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

interface ScrollHeaderProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
}

export function ScrollHeader({ children, className, ...props }: ScrollHeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    let ticking = false;
    let lastScrolled = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrolled = window.scrollY > 20;
          if (scrolled !== lastScrolled) {
            lastScrolled = scrolled;
            setIsScrolled(scrolled);
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    // Initial check in case of page reload halfway down
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <header
      data-scrolled={isScrolled || undefined}
      className={cn(
        "fixed top-0 right-0 left-0 z-50 w-full border-b transition-colors duration-300",
        isScrolled
          ? "border-hairline bg-background/95 md:bg-background/90 md:backdrop-blur-md"
          : "bg-background border-transparent md:bg-transparent",
        className
      )}
      {...props}
    >
      {children}
    </header>
  );
}
