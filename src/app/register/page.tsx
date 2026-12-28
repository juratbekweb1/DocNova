"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { signIn, useSession } from "next-auth/react";
import { safeCallbackPath } from "@/lib/safe-callback";

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refCode = searchParams.get("ref") || searchParams.get("r") || "";
  const callbackUrl = safeCallbackPath(searchParams.get("callbackUrl")) ?? "/?auth=success";
  const { status } = useSession();
  const [_error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") {
      router.push(callbackUrl);
    }
  }, [status, callbackUrl, router]);

  const handleRegister = async (data: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.email,
          name: `${data.firstName} ${data.lastName}`,
          phone: data.phone,
          password: data.password,
          referralCode: refCode || undefined,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Ro‘yxatdan o‘tishda xatolik");
        throw new Error(result.error || "Ro‘yxatdan o‘tishda xatolik");
      }

      const loginResult = await signIn("credentials", {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      if (!loginResult?.error) {
        router.push(callbackUrl);
        router.refresh();
        return;
      }

      router.push("/login?registered=1");
    } catch (error) {
      setError((error as Error).message || "Xatolik yuz berdi. Qaytadan urinib ko‘ring.");
      throw error;
    }
  };

  return (
    <div className="auth-bg flex min-h-screen items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-md"
      >
        {refCode && (
          <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-center text-xs font-semibold text-emerald-400 backdrop-blur-md">
            🎁 Siz do&apos;stingiz taklifi orqali keldingiz! Ro&apos;yxatdan o&apos;tgach sizga
            qo&apos;shimcha +1 bepul bonus token beriladi.
          </div>
        )}
        <RegisterForm
          onSubmit={handleRegister}
          // The invitation bonus is given only by the form below.
          onGoogle={
            refCode
              ? undefined
              : () => signIn("google", { callbackUrl }, { prompt: "select_account" })
          }
        />
      </motion.div>
    </div>
  );
}

export default function RegisterPage() {
  // No Suspense here: the browser wakes such a part only on the first click, which gets lost.
  return <RegisterContent />;
}
