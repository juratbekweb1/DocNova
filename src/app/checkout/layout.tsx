import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "To‘lov",
  description:
    "DocNova obunasi yoki tokenlar uchun Uzcard, Humo va Visa kartalari orqali onlayn to‘lov.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
