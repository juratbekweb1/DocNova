import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Parol generatori",
  description: "Kuchli va xavfsiz parollarni bepul yarating.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
