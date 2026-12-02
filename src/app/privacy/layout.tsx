import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Maxfiylik siyosati",
  description: "DocNova shaxsiy ma’lumotlarni qanday to‘plashi, saqlashi va himoya qilishi haqida.",
  alternates: { canonical: "/privacy" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
