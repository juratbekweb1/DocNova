import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Telegram botni ulash",
  description: "DocNova hisobingizni Telegram bot bilan bog‘lang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
