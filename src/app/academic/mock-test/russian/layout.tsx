import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rus tili mock testi",
  description: "Rus tili bo‘yicha onlayn mock test va natijalar tahlili.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
