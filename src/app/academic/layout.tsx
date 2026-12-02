import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Akademik ishlar",
  description:
    "Referat, mustaqil ish, BMI, amaliy ish va esse — AI yordamida OTM talablari asosida.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
