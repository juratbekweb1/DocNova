import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Esse yozish",
  description: "Akademik esse va insho matnlarini AI yordamida reja asosida tez tayyorlang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
