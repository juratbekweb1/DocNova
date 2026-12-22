"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LOGIN_ERRORS, LoginForm } from "@/components/auth/LoginForm";
import { signIn, useSession } from "next-auth/react";
import { safeCallbackPath } from "@/lib/safe-callback";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const [_error, setError] = useState<string | null>(null);

  const returnPath = safeCallbackPath(searchParams.get("callbackUrl"));
  const callbackUrl = returnPath ?? "/?auth=success";

  // Auto redirect if already authenticated or OAuth completes
  useEffect(() => {
    if (status === "authenticated") {
      router.push(callbackUrl);
    }
  }, [status, callbackUrl, router]);

  const handleLogin = async (data: { email: string; password: string; totpCode?: string }) => {
    try {
      const result = await signIn("credentials", {
        email: data.email,
        password: data.password,
        ...(data.totpCode ? { totpCode: data.totpCode } : {}),
        redirect: false,
      });

      if (result?.error) {
        setError(result.error);
        return { error: result.error };
      }

      router.push(callbackUrl);
      router.refresh();
      return {};
    } catch (_error) {
      setError("Xatolik yuz berdi. Qaytadan urinib ko‘ring.");
      return { error: "Xatolik yuz berdi. Qaytadan urinib ko‘ring." };
    }
  };

  const handleForgotPassword = () => {
    router.push("/forgot-password");
  };

  const handleOAuthProviderClick = (provider: string) => {
    signIn(
      provider,
      { callbackUrl },
      provider === "google" ? { prompt: "select_account" } : undefined
    );
  };

  return (
    <div className="auth-bg flex min-h-screen items-center justify-center px-4 py-12">
      {/* Animated orbs */}
      <div className="auth-orb auth-orb-1" />
      <div className="auth-orb auth-orb-2" />
      <div className="auth-orb auth-orb-3" />
      <div className="auth-orb auth-orb-4" />

      {/* Sparkling particles */}
      <div className="auth-particle auth-particle-1" />
      <div className="auth-particle auth-particle-2" />
      <div className="auth-particle auth-particle-3" />
      <div className="auth-particle auth-particle-4" />
      <div className="auth-particle auth-particle-5" />

      <div className="relative z-10 w-full max-w-md">
        {searchParams.get("error") === "AccessDenied" ? (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300"
          >
            {LOGIN_ERRORS["Account is closed"]}
          </p>
        ) : null}
        <LoginForm
          // A new user who came from checkout goes back there after signing up.
          registerHref={
            returnPath ? `/register?callbackUrl=${encodeURIComponent(returnPath)}` : "/register"
          }
          onLogin={handleLogin}
          onForgotPassword={handleForgotPassword}
          onOAuthProviderClick={handleOAuthProviderClick}
        />
      </div>
    </div>
  );
}
