import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ro‘yxatdan o‘tish",
  description:
    "Ro‘yxatdan o‘ting va 3 ta bepul token bilan birinchi akademik ishingizni tayyorlang.",
  alternates: { canonical: "/register" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
