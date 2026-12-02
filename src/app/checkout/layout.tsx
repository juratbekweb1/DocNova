import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "To‘lov",
  description: "DocNova obunasi yoki tokenlar uchun Payme va Click orqali to‘lov.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
