import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Versiyalar tarixi",
  description: "Hujjat versiyalarini saqlash va oldingi holatga qaytarish.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
