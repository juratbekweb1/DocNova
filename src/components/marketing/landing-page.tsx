"use client";

import React from "react";
import { HeroSection } from "./hero-section";
import { ServicesGridSection } from "./services-grid-section";
import { PricingSection } from "./pricing-section";
import {
  ClosingCta,
  FaqSection,
  FiguresStrip,
  ProcessSection,
  StandardsSection,
} from "./landing-sections";
import { SiteFooter } from "./site-footer";
import { AcademicBackground3D } from "./academic-background-3d";

const structuredData = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "DocNova",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description:
    "DocNova — Talabalar va mutaxassislar uchun milliy AI platformasi. Kurs ishlari, referatlar, BMI, taqdimotlar va rezyumelarni soniyalarda tayyorlang.",
  url: "https://www.docnova.uz",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "UZS",
  },
};

export function LandingPage() {
  return (
    <div className="bg-background text-foreground relative min-h-screen w-full max-w-full overflow-x-clip">
      <AcademicBackground3D />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <div id="main-content" className="relative z-10 w-full max-w-full overflow-x-clip">
        <HeroSection />
        <FiguresStrip />

        <div id="services" className="scroll-mt-20">
          <div id="students" className="scroll-mt-20">
            <ServicesGridSection />
          </div>
        </div>

        <ProcessSection />
        <StandardsSection />
        <PricingSection />
        <FaqSection />
        <ClosingCta />
      </div>

      <div className="relative z-10">
        <SiteFooter />
      </div>
    </div>
  );
}
