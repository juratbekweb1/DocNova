import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Diplom ishi (BMI) generatori",
  description:
    "Bitiruv malakaviy ishi (BMI) rejasi va boblarini OTM standartlariga mos holda AI yordamida tayyorlang.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
