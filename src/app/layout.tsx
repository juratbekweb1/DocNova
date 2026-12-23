import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { AuthSessionProvider } from "@/components/providers/session-provider";
import { LanguageProvider } from "@/components/providers/language-provider";
import { SubscriptionProvider } from "@/components/providers/subscription-provider";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { getUserSubscription } from "@/lib/billing/subscription";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  // Only small labels use it: let the stylesheet and the main font arrive first.
  preload: false,
});

// Display serif for headlines: the "printed page" voice of the brand.
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin", "latin-ext"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
});

import { ThemeProvider } from "@/components/providers/theme-provider";

export const metadata: Metadata = {
  metadataBase: new URL("https://docnova.uz"),
  title: {
    default: "DocNova | AI yordamida kurs ishi, referat va diplom ishi",
    template: "%s | DocNova",
  },
  description:
    "DocNova OTM talablariga mos kurs ishi, diplom ishi (BMI), referat, mustaqil ish va prezentatsiyalarni titul varag‘i, mundarija va adabiyotlar ro‘yxati bilan Word va PDF formatida tayyorlaydi.",
  keywords: [
    "kurs ishi",
    "referat",
    "mustaqil ish",
    "diplom ishi",
    "BMI",
    "prezentatsiya",
    "amaliy ish",
    "AI akademik yordamchi",
  ],
  authors: [{ name: "DocNova Team" }],
  openGraph: {
    title: "DocNova | AI yordamida kurs ishi, referat va diplom ishi",
    description:
      "Kurs ishidan diplomgacha — daqiqalarda. OTM talablariga mos akademik ishlar Word va PDF formatida.",
    url: "https://docnova.uz",
    siteName: "DocNova",
    locale: "uz_UZ",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "DocNova | Akademik hujjatlar uchun sun’iy intellekt",
    description: "Kurs ishi, referat, BMI va prezentatsiyalar — daqiqalarda.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0f17" },
  ],
};

import { cookies, headers } from "next/headers";
import { Lang } from "@/components/providers/language-provider";
import { ThemeEnforcer } from "@/components/providers/theme-enforcer";
import { AppLayoutWrapper } from "@/components/layout/app-layout-wrapper";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [session, cookieStore, headerStore] = await Promise.all([
    getServerSession(authOptions),
    cookies(),
    headers(),
  ]);

  const subscription = session?.user?.id
    ? await getUserSubscription(session.user.id)
    : { isPremium: false, features: {} };

  const initialLang = (cookieStore.get("NEXT_LOCALE")?.value as Lang) || "uz";
  // Uzbek Latin spelling: old (1995) or the new 2026 alphabet. Same name as UZ_SCRIPT_COOKIE.
  const initialUzScript = cookieStore.get("NEXT_UZ_SCRIPT")?.value === "new" ? "new" : "old";
  const nonce = headerStore.get("x-nonce") ?? undefined;

  return (
    <html
      lang={initialLang}
      translate="no"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta charSet="utf-8" />
        <meta name="google" content="notranslate" />
      </head>
      <body
        className="bg-background text-foreground flex min-h-dvh flex-col overflow-x-clip"
        suppressHydrationWarning
      >
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem nonce={nonce}>
          <ThemeEnforcer />
          <AuthSessionProvider session={session}>
            <SubscriptionProvider initialData={subscription}>
              <LanguageProvider initialLang={initialLang} initialUzScript={initialUzScript}>
                <AppLayoutWrapper>{children}</AppLayoutWrapper>
              </LanguageProvider>
            </SubscriptionProvider>
          </AuthSessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
