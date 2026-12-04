import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Amaliy ish generatori",
  description:
    "Amaliy (laboratoriya) ishlarni OTM talablari asosida AI yordamida Word va PDF formatida tayyorlang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
