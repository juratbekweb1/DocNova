import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Hujjatlar", template: "%s | DocNova" },
  description: "Rasmiy arizalar, rezyume va akademik shablonlarni tayyorlang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
