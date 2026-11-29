import AcademicReferralPage from "@/app/academic/referral/page";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Do'stingni taklif qil va bepul token ol | DocNova Referal Dasturi",
  description:
    "DocNova referal dasturi orqali do'stlaringiz va kursdoshlaringizni taklif qiling, har bir do'stingiz uchun bepul akademik tokenlarga ega bo'ling.",
};

export default function ReferralPage() {
  return <AcademicReferralPage />;
}
