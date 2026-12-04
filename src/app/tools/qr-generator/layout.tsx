import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "QR kod generatori",
  description: "Havola, matn va kontaktlar uchun QR kodni bepul yarating va yuklab oling.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
