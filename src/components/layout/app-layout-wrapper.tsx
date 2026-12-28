"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { NewYearGreeting } from "@/components/holiday/new-year-greeting";
import { Snow } from "@/components/holiday/snow";
import { Toaster } from "@/components/ui/toaster";
import { LimitPaywallModal } from "@/components/modals/limit-paywall-modal";
import { FeedbackWidget } from "@/components/modals/feedback-widget";
import { toast as sonnerToast, Toaster as SonnerToaster } from "sonner";
import React, { useEffect } from "react";
import { useSession } from "next-auth/react";

/** What NextAuth's error codes mean for the person signing in. */
export function authErrorMessage(code: string): string {
  if (code === "AccessDenied") {
    return "Bu hisob yopilgan. Savolingiz bo'lsa, yordam xizmatiga yozing.";
  }
  if (code === "OAuthAccountNotLinked") {
    return "Bu Google hisobi saytdagi boshqa hisobga ulangan. Avval hisobingizdan chiqing, keyin qayta kiring.";
  }
  return "Kirib bo'lmadi. Tugmani yana bir marta bosing — qaytadan ro'yxatdan o'tish shart emas.";
}

export function AppLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { status } = useSession();

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Detect if we just arrived with ?auth=success OR ?error=...
    const params = new URLSearchParams(window.location.search);
    const authStatus = params.get("auth");
    const authError = params.get("error");

    if (authStatus === "success" && status === "authenticated") {
      params.delete("auth");
      const nextQuery = params.toString();
      const cleanUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ""}`;
      window.history.replaceState({}, "", cleanUrl);

      // The same words fit a first and a returning sign-in: naming registration here made people
      // who came back with Google think they had been registered again.
      sonnerToast.success("Xush kelibsiz! Hisobingizga kirdingiz.", {
        duration: 5000,
        style: {
          backgroundColor: "#065f46",
          color: "#ffffff",
          borderColor: "#10b981",
        },
      });
    } else if (authError) {
      params.delete("error");
      const nextQuery = params.toString();
      const cleanUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ""}`;
      window.history.replaceState({}, "", cleanUrl);

      // TASK 3: Color-coded Red notification for Auth Error
      sonnerToast.error(authErrorMessage(authError), {
        duration: 9000,
        style: {
          backgroundColor: "#7f1d1d",
          color: "#ffffff",
          borderColor: "#ef4444",
        },
      });
    }
  }, [pathname, status]);

  const isDashboard =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/super-admin") ||
    pathname.startsWith("/tools") ||
    (pathname.startsWith("/help") && status === "authenticated");

  return (
    <>
      {!isDashboard && <Navbar />}
      <Snow />
      <main
        className={`w-full max-w-full min-w-0 flex-1 overflow-x-clip border-none outline-none ${
          !isDashboard ? "pt-16 md:pt-20" : ""
        }`}
      >
        {children}
      </main>
      <LimitPaywallModal />
      <FeedbackWidget />
      <NewYearGreeting />
      <Toaster />
      {/* Top Sonner Toaster for Color-Coded Notifications */}
      <SonnerToaster
        position="top-center"
        richColors
        closeButton
        theme="dark"
        toastOptions={{
          className: "text-xs sm:text-sm font-semibold rounded-2xl shadow-2xl",
        }}
      />
    </>
  );
}
