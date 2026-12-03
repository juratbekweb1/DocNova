import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kurs ishi generatori",
  description:
    "Titul, mundarija, boblar va adabiyotlar ro‘yxati bilan kurs ishini AI yordamida tayyorlang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
