import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Titul varaq generatori",
  description: "OTM standartiga mos titul varag‘ini Word va PDF formatida tayyorlang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
