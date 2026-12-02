import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Yordam markazi",
  description: "DocNova bo‘yicha ko‘p beriladigan savollar va yordam.",
  alternates: { canonical: "/help" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
