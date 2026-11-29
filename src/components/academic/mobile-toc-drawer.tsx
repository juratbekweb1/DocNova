"use client";

import React, { useState } from "react";
import { ListFilter, X, ChevronRight, BookOpen } from "lucide-react";

export interface TocItem {
  pageNumber: number;
  title: string;
  type?: string;
}

interface MobileTocDrawerProps {
  items: TocItem[];
  activeIndex?: number;
  onSelect: (index: number) => void;
  className?: string;
}

export function MobileTocDrawer({
  items,
  activeIndex = 0,
  onSelect,
  className = "",
}: MobileTocDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!items || items.length === 0) return null;

  return (
    <>
      {/* Floating Sticky Button on Mobile */}
      <div className={`fixed right-4 bottom-6 z-40 md:hidden print:hidden ${className}`}>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 rounded-full border border-sky-400/50 bg-[#070e24]/90 px-4 py-2.5 text-xs font-bold text-white shadow-2xl backdrop-blur-xl transition hover:scale-105 active:scale-95 dark:bg-slate-900/95"
          style={{
            boxShadow: "0 10px 30px rgba(14,165,233,0.35), 0 0 15px rgba(56,189,248,0.2)",
          }}
        >
          <ListFilter className="h-4 w-4 text-cyan-400" />
          <span>Mundarija ({items.length} bet)</span>
          <span className="flex h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
        </button>
      </div>

      {/* Bottom Sheet Drawer Backdrop */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 backdrop-blur-sm md:hidden">
          {/* Overlay click to close */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => setIsOpen(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setIsOpen(false);
              }
            }}
            className="absolute inset-0 cursor-pointer"
            aria-label="Yopish"
          />

          {/* Drawer Sheet */}
          <div className="animate-in slide-in-from-bottom relative z-10 flex max-h-[80vh] w-full flex-col rounded-t-3xl border-t border-sky-500/30 bg-[#0a1226] text-white shadow-2xl duration-300">
            {/* Grab Bar */}
            <div className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-slate-700" />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-cyan-400" />
                <h3 className="text-sm font-bold">Mundarija bo&apos;yicha sakrash</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Items List */}
            <div className="flex-1 space-y-1.5 divide-y divide-slate-800/40 overflow-y-auto p-4">
              {items.map((item, idx) => {
                const isActive = activeIndex === idx;
                const cleanTitle = (item.title || `Sahifa ${item.pageNumber}`).replace(
                  /^#+\s*/,
                  ""
                );

                return (
                  <button
                    key={item.pageNumber}
                    type="button"
                    onClick={() => {
                      onSelect(idx);
                      setIsOpen(false);
                      // Scroll into view if element exists
                      const pageEl = document.getElementById(`coursework-page-${item.pageNumber}`);
                      if (pageEl) {
                        pageEl.scrollIntoView({ behavior: "smooth", block: "start" });
                      }
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl p-3 text-left transition ${
                      isActive
                        ? "border border-sky-400/50 bg-sky-500/20 font-bold text-sky-300"
                        : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate pr-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-800 font-mono text-[11px] text-slate-400">
                        {item.pageNumber}
                      </span>
                      <span className="truncate text-xs">{cleanTitle}</span>
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="border-t border-slate-800/80 p-3 text-center text-[11px] text-slate-400">
              Tanlangan sahifaga avtomatik o&apos;tadi
            </div>
          </div>
        </div>
      )}
    </>
  );
}
