import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "IELTS mock test",
  description: "IELTS formatidagi onlayn mock test bilan imtihonga tayyorlaning.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
