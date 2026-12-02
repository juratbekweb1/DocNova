import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bepul asboblar",
  description:
    "PDF birlashtirish, PDF siqish, PDF dan Word ga, so‘z hisoblagich va boshqa bepul onlayn asboblar.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
