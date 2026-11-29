import AcademicExamPrepPage from "@/app/academic/exam-prep/page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hemis va Oraliq Nazorat | AI Test & Bilet Yechuvchi — DocNova",
  description:
    "Hemis tizimi oraliq va yakuniy nazoratlari, bilet savollari, variantli testlar yechimlari va kamera orqali tezkor AI test yechish yordamchisi.",
};

export default function HemisNazoratPage() {
  return <AcademicExamPrepPage />;
}
