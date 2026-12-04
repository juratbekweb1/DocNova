import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tokenlar",
  description: "Akademik tokenlar balansi va ularni to‘ldirish.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
