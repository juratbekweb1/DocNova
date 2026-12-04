import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Referal dasturi",
  description: "Do‘stlaringizni taklif qiling va bepul akademik tokenlarga ega bo‘ling.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
