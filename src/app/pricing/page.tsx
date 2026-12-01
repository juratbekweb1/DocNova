"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import { PricingSection } from "@/components/marketing/pricing-section";
import { SiteFooter } from "@/components/marketing/site-footer";
import { AcademicBackground3D } from "@/components/marketing/academic-background-3d";

const providers = ["Payme", "Click", "Uzum Bank"];

export default function PricingPage() {
  return (
    <div className="bg-background relative min-h-screen overflow-x-clip">
      <AcademicBackground3D />
      <div className="relative z-10">
        <PricingSection />

        <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8 lg:px-10">
          <div className="bg-surface-sunken/70 flex flex-col items-start justify-between gap-6 rounded-[1.5rem] px-7 py-8 sm:flex-row sm:items-center sm:px-10">
            <div className="flex items-start gap-4">
              <ShieldCheck className="text-foreground mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.5} />
              <div>
                <p className="text-foreground text-[0.9375rem] font-medium">
                  Ishonchli va xavfsiz to&apos;lov
                </p>
                <p className="text-foreground-secondary mt-1 text-sm">
                  To&apos;lovlar mahalliy to&apos;lov tizimlari orqali amalga oshiriladi.
                </p>
              </div>
            </div>
            <ul className="flex flex-wrap items-center gap-x-8 gap-y-3">
              {providers.map((name) => (
                <li
                  key={name}
                  className="text-foreground-secondary font-display text-[1.375rem] leading-none"
                >
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <SiteFooter />
      </div>
    </div>
  );
}
