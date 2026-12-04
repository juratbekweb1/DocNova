import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ingliz tili mock testi",
  description: "Ingliz tili bo‘yicha onlayn mock test: grammatika, lug‘at va o‘qish bo‘limlari.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
