import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Suhbatga tayyorlanish",
  description: "Ish suhbati savollariga AI yordamida tayyorlaning va javoblaringizni mashq qiling.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
