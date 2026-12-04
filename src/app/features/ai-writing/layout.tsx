import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI yozish imkoniyati",
  description: "DocNova AI yordamida akademik va rasmiy matnlarni qanday yozishini bilib oling.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
