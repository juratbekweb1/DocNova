"use client";

import React from "react";
import { PricingSection } from "@/components/marketing/pricing-section";
import { SiteFooter } from "@/components/marketing/site-footer";
import { AcademicBackground3D } from "@/components/marketing/academic-background-3d";

export default function PricingPage() {
  return (
    <div className="bg-background relative min-h-screen overflow-x-clip">
      <AcademicBackground3D />
      <div className="relative z-10">
        <PricingSection />

        <SiteFooter />
      </div>
    </div>
  );
}
