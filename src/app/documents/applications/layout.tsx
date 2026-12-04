import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Arizalar",
  description: "Rasmiy ariza va xatlarni tayyor shablonlar asosida tayyorlang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
