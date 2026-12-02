import type { Metadata } from "next";
import { LandingPage } from "../components/marketing/landing-page";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return <LandingPage />;
}
