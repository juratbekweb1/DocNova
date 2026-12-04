import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PDF dan Word ga",
  description: "PDF fayllarni tahrirlanadigan Word (DOCX) formatiga bepul o‘giring.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
