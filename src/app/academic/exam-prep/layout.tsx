import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Imtihonga tayyorlanish",
  description:
    "Oraliq va yakuniy nazorat savollari, testlar va biletlarga AI yordamida tayyorlaning.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
