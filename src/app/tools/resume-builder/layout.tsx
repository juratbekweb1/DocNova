import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rezyume yaratish",
  description: "Professional rezyume (CV)ni tayyor shablonlar asosida tez yarating.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
