import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI matn yozuvchi",
  description: "Matnlarni qayta yozish, sayqallash va uslubini yaxshilash uchun AI vosita.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
