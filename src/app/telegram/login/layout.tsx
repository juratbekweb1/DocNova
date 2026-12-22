import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Telegram orqali kirish",
  robots: { index: false, follow: false },
};

export default function TelegramLoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
