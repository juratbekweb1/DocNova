import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CV tahlilchisi",
  description: "Rezyumengizni ATS talablari bo‘yicha tahlil qiling va tavsiyalar oling.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
