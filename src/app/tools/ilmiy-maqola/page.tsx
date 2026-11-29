import ScientificArticlePage from "@/app/academic/ilmiy-maqola/page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "OAK va Scopus Ilmiy Maqola Generator | IMRAD Formati — DocNova",
  description:
    "Magistrlar, doktorantlar va ilmiy izlanuvchilar uchun OAK va Scopus talablari bo'yicha ilmiy maqolalar hamda tezislarni generatsiya qilish.",
};

export default function ToolsScientificArticlePage() {
  return <ScientificArticlePage />;
}
