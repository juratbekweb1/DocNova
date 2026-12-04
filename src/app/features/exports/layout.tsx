import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Eksport formatlari",
  description: "Hujjatlarni DOCX, PDF va PPTX formatlarida yuklab olish.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
