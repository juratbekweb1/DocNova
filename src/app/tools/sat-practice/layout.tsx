import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SAT mashqlari",
  description: "SAT imtihoniga onlayn mashq savollari bilan tayyorlaning.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
