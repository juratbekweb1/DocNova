import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rezyume yaratish",
  description: "Professional rezyume (CV)ni tez va oson yarating.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
