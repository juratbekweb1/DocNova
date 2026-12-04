import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI o‘quv yordamchisi",
  description: "Ma’ruza va konspektlardan qisqa xulosa, savol-javob va test tuzuvchi AI yordamchi.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
