import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Referat va mustaqil ish generatori",
  description:
    "Referat va mustaqil ishlarni reja, kirish, xulosa va adabiyotlar bilan 2 daqiqada tayyorlang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
