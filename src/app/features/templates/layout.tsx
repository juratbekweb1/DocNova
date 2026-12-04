import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shablonlar",
  description: "OTM va rasmiy hujjatlar uchun tayyor shablonlar.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
