import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rezyume (CV) yaratish",
  description: "ATS talablariga mos rezyumeni bir necha daqiqada tayyorlang.",
  alternates: { canonical: "/cv-builder" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
