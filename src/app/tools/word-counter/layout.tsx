import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "So‘z hisoblagich",
  description: "Matndagi so‘zlar, belgilar va jumlalar sonini bepul hisoblang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
