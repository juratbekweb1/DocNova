import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Prezentatsiya (PPTX) generatori",
  description:
    "Mavzu yoki kurs ishi asosida PowerPoint (PPTX) prezentatsiyani AI yordamida tayyorlang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
