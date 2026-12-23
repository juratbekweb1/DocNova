"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Menu } from "lucide-react";

const loadPanel = () => import("./mobile-menu-panel");
const MobileMenuPanel = dynamic(() => loadPanel().then((m) => m.MobileMenuPanel), { ssr: false });

export function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [used, setUsed] = useState(false);

  // The drawer is not needed to show the page: fetch it once everything else is in.
  useEffect(() => {
    const load = () => void loadPanel().catch(() => {});
    if (document.readyState === "complete") {
      const timer = setTimeout(load, 1500);
      return () => clearTimeout(timer);
    }
    window.addEventListener("load", load, { once: true });
    return () => window.removeEventListener("load", load);
  }, []);

  return (
    <div className="flex items-center xl:hidden">
      <button
        onClick={() => {
          setUsed(true);
          setIsOpen(true);
        }}
        className="text-foreground-secondary hover:text-foreground hover:bg-surface-elevated focus-visible:ring-primary -mr-2 rounded-md p-2 transition-colors focus-visible:ring-2 focus-visible:outline-none"
        aria-label="Open mobile menu"
        aria-expanded={isOpen}
      >
        <Menu className="h-6 w-6" />
      </button>
      {used && <MobileMenuPanel isOpen={isOpen} onClose={() => setIsOpen(false)} />}
    </div>
  );
}
