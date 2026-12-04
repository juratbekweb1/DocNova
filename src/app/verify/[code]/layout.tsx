import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hujjatni tekshirish",
  description: "DocNova tomonidan tayyorlangan hujjatning haqiqiyligini tekshiring.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
