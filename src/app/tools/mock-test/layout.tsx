import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mock testlar",
  description: "Til bo‘yicha onlayn mock testlar va natija tahlili.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
