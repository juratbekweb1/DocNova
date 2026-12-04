import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kurs ishi yaratish",
  description:
    "OTM talablariga mos kurs ishi: titul varag‘i, mundarija, uch bob, xulosa va adabiyotlar ro‘yxati bilan Word va PDF formatida.",
  alternates: { canonical: "/coursework" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
