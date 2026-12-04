import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Turk tili mock testi",
  description: "Turk tili bo‘yicha onlayn mock test va natijalar tahlili.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
