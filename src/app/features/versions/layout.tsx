import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Versiyalar tarixi",
  description: "CV nusxalarini nom berib saqlash, solishtirish va eskisini qaytarish.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
