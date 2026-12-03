import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF siqish",
  description: "PDF fayllar hajmini sifatni saqlagan holda bepul onlayn kichraytiring.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
