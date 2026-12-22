import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI ish suhbati (mock interview)",
  description:
    "Ish suhbatiga AI bilan tayyorlaning: lavozimingizga mos 5 ta savol, halol ball va aniq maslahatlar.",
  alternates: { canonical: "/mock-test" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
