import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Narxlar va tariflar",
  description:
    "DocNova tariflari: 3 ta bepul token, Pro va Premium obunalar. Kurs ishi, referat, BMI va prezentatsiyalar uchun oylik limitlar.",
  alternates: { canonical: "/pricing" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
