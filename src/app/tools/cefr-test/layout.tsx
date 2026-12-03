import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CEFR darajani aniqlash testi",
  description: "Ingliz tili bilish darajangizni (A1–C2) bepul onlayn test orqali aniqlang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
