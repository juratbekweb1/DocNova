import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Matnni sayqallash",
  description: "Matningizni AI yordamida qayta yozing va akademik uslubga keltiring.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
