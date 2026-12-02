import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kirish",
  description: "DocNova kabinetingizga kiring.",
  alternates: { canonical: "/login" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
