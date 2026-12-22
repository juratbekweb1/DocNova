"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2, Send } from "lucide-react";
import { AuthCard } from "@/components/auth/AuthCard";
import { InAppBrowserNotice } from "@/components/auth/InAppBrowserNotice";

const BOT_LOGIN_URL = "https://t.me/DocNovaAI_bot?start=login";

export function TelegramLoginCard({ token }: { token: string | null }) {
  const router = useRouter();
  const [state, setState] = useState<"ready" | "busy" | "failed">(token ? "ready" : "failed");

  // Signing in waits for a click: a link that was only opened or previewed is not used up.
  async function handleSignIn() {
    setState("busy");
    const result = await signIn("telegram", { token, redirect: false }).catch(() => null);
    if (result?.ok && !result.error) {
      router.push("/?auth=success");
    } else {
      setState("failed");
    }
  }

  return (
    <AuthCard>
      <InAppBrowserNotice />
      <div className="space-y-5 text-center">
        <h1 className="text-foreground text-2xl font-bold">
          {state === "failed" ? "Havola ishlamadi" : "Telegram orqali kirish"}
        </h1>
        <p className="text-foreground-secondary text-sm">
          {state === "failed"
            ? "Havola bir marta va 10 daqiqa ishlaydi. Botdan yangisini oling."
            : "Bu havolani o‘zingiz @DocNovaAI_bot botidan olgan bo‘lsangiz, kirishni tasdiqlang."}
        </p>
        {state === "failed" ? (
          <a
            href={BOT_LOGIN_URL}
            className="bg-primary text-primary-foreground flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 font-semibold transition hover:opacity-90"
          >
            <Send className="h-4 w-4" />
            Yangi havola olish
          </a>
        ) : (
          <button
            type="button"
            onClick={handleSignIn}
            disabled={state === "busy"}
            className="bg-primary text-primary-foreground flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 font-semibold transition hover:opacity-90 disabled:opacity-60"
          >
            {state === "busy" && <Loader2 className="h-4 w-4 animate-spin" />}
            Hisobimga kirish
          </button>
        )}
      </div>
    </AuthCard>
  );
}
