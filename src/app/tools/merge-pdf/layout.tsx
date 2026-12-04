import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF birlashtirish",
  description: "Bir nechta PDF faylni bitta faylga bepul onlayn birlashtiring.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
