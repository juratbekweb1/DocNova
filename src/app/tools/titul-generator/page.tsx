import TitulGeneratorPage from "@/app/academic/titul-generator/page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hemis Titul Varaq Generator | OTM Standart Word & PDF — DocNova",
  description:
    "Kurs ishlari, BMI, mustaqil ish va referatlar uchun OTM rasmiy standarti bo'yicha titul varaq yaratish va Word/PDF yuklab olish.",
};

export default function ToolsTitulGeneratorPage() {
  return <TitulGeneratorPage />;
}
