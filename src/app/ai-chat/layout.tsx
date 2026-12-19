import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Chat",
  description:
    "DocNova AI Chat: o'qish, uy vazifalari va akademik yozuv bo'yicha savollaringizga darhol javob.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
