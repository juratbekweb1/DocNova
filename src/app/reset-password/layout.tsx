import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Yangi parol",
  description: "DocNova hisobingiz uchun yangi parol o‘rnating.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
