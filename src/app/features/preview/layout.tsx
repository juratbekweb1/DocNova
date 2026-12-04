import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Jonli ko‘rib chiqish",
  description: "Hujjatni yuklab olishdan oldin jonli ko‘rinishda tekshiring.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
