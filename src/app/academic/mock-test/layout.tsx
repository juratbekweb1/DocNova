import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Mock testlar", template: "%s | DocNova" },
  description: "Ingliz, rus va turk tillari bo‘yicha onlayn mock testlar va natija tahlili.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
