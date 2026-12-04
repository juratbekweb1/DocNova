import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ATS formatlash",
  description: "Rezyumelarni ATS tizimlariga mos formatlash imkoniyati.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
