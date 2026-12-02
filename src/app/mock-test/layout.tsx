import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mock test",
  description:
    "Ingliz, rus yoki turk tilida mock test topshiring va AI orqali IELTS, TRKI yoki TÖMER darajangizni bilib oling.",
  alternates: { canonical: "/mock-test" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
