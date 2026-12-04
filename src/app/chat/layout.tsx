import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI yordamchi",
  description: "Akademik savollaringiz uchun DocNova AI chat yordamchisi.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
