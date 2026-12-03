import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ilmiy maqola generatori",
  description:
    "IMRAD formatidagi ilmiy maqolalarni OAK va xalqaro jurnallar talablari asosida tayyorlang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
