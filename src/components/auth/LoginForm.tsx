"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, Smartphone } from "lucide-react";
import { AuthCard } from "./AuthCard";
import { GoogleButton } from "./GoogleButton";
import { InAppBrowserNotice } from "./InAppBrowserNotice";
import { PasswordInput } from "./PasswordInput";

export type LoginFormData = {
  email: string;
  password: string;
  /** The app code (or a backup code) when the account asks for one. */
  totpCode?: string;
};

/** What sign-in answers, in words the user understands. */
export const LOGIN_ERRORS: Record<string, string> = {
  "Invalid 2FA token": "Kod noto‘g‘ri yoki eskirgan. Ilovadagi yangi kodni kiriting.",
  "Account is closed": "Bu hisob yopilgan. Savolingiz bo‘lsa, yordam xizmatiga yozing.",
};

type LoginFormProps = {
  registerHref?: string;
  onOAuthProviderClick?: (provider: string) => void;
  onLogin?: (data: LoginFormData) => Promise<{ error?: string } | void> | void;
  onForgotPassword?: (data?: unknown) => Promise<unknown> | void;
};

export function LoginForm({
  onOAuthProviderClick,
  onLogin,
  onForgotPassword,
  registerHref = "/register",
}: LoginFormProps) {
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEmailLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!onLogin) return;
    if (!email.trim() || !password) {
      setError("Email va parolni kiriting.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await onLogin({
        email: email.trim(),
        password,
        totpCode: needsCode ? totpCode.trim() : undefined,
      });
      if (result && result.error === "2FA token required") {
        setNeedsCode(true);
      } else if (result && result.error) {
        const lockMinutes = result.error.match(/^Account is locked.* (\d+) minutes/)?.[1];
        setError(
          lockMinutes
            ? `Juda ko‘p noto‘g‘ri urinish. ${lockMinutes} daqiqadan keyin qayta urinib ko‘ring.`
            : (LOGIN_ERRORS[result.error] ??
                "Email yoki parol noto‘g‘ri. Google orqali ro‘yxatdan o‘tgan bo‘lsangiz, yuqoridagi “Google orqali kirish” tugmasini bosing.")
        );
      }
    } catch {
      setError("Xatolik yuz berdi. Qaytadan urinib ko‘ring.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard>
      <div className="flex flex-col items-center justify-center pb-6 text-center">
        <div className="bg-ink text-ink-foreground dark:bg-foreground dark:text-background relative mb-6 flex h-14 w-14 items-center justify-center rounded-2xl shadow-md">
          <Smartphone className="h-6 w-6" strokeWidth={1.5} />
          <span className="bg-gilt absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full" />
        </div>
        <h2 className="font-display text-foreground text-[2rem] leading-tight">
          Hisobingizga kiring
        </h2>
        <p className="text-foreground-secondary mt-2 text-sm">
          Telegram orqali — SMS kerak emas. Birinchi marta hisobingizni ulaysiz.
        </p>
      </div>

      {/* Notice for iPhone in-app browsers */}
      <InAppBrowserNotice />

      <div className="bg-surface-elevated mb-6 rounded-2xl p-5">
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="bg-surface text-foreground ring-hairline flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] shadow-xs ring-1">
              1
            </div>
            <p className="text-foreground text-sm font-medium">
              Botni oching va “Start”ni bosing
              <span className="text-foreground-secondary mt-0.5 block text-xs font-normal">
                @DocNovaAI_bot
              </span>
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="bg-surface text-foreground ring-hairline flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] shadow-xs ring-1">
              2
            </div>
            <p className="text-foreground text-sm font-medium">
              Bot sizga kirish havolasini yuboradi
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="bg-surface text-foreground ring-hairline flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] shadow-xs ring-1">
              3
            </div>
            <p className="text-foreground text-sm font-medium">
              Havolani bosing va kirishni tasdiqlang
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <button
          type="button"
          onClick={() => window.open("https://t.me/DocNovaAI_bot?start=login", "_blank")}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#2AABEE] px-4 text-sm font-medium text-white shadow-sm transition-[background-color,box-shadow] hover:bg-[#229ED9] hover:shadow-md"
        >
          <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 0C5.372 0 0 5.373 0 12s5.372 12 12 12 12-5.373 12-12S18.628 0 12 0zm5.562 8.161c-.18.717-.962 4.084-1.362 5.411-.168.56-.505 1.24-.857 1.24-.341 0-.749-.311-1.229-.624l-3.32-2.19c-.439-.289-.92-.686-.06-1.52.215-.208 2.05-1.92 2.148-2.079.13-.217-.035-.195-.198-.088l-3.155 2.12c-.442.296-.856.44-1.296.43-.44-.01-1.045-.178-1.554-.343-.51-.166-1.125-.333-1.125-.76 0-.256.248-.567.564-.812 2.657-1.446 5.86-3.23 7.822-4.148 2.457-1.147 3.322-1.326 3.79-1.326.467 0 .848.165.98.508.131.341.05.908-.148 1.48z" />
          </svg>
          Telegram orqali kirish
        </button>

        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center">
            <div className="border-hairline w-full border-t" />
          </div>
          <div className="text-foreground-secondary relative flex justify-center text-xs">
            <span className="bg-surface px-2">yoki</span>
          </div>
        </div>

        <GoogleButton
          label="Google orqali kirish"
          onClick={() => onOAuthProviderClick?.("google")}
        />

        {onLogin ? (
          showEmailForm ? (
            <form onSubmit={handleEmailLogin} className="space-y-3 pt-2" noValidate>
              {error ? (
                <p
                  role="alert"
                  className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-400"
                >
                  {error}
                </p>
              ) : null}
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="text-foreground-secondary block text-sm font-medium"
                >
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="border-border bg-surface text-foreground placeholder:text-foreground-secondary/50 focus:border-primary focus:ring-primary/40 w-full rounded-xl border px-4 py-3 text-sm transition focus:ring-1 focus:outline-none"
                />
              </div>
              <PasswordInput
                id="login-password"
                label="Parol"
                value={password}
                onChange={setPassword}
                placeholder="Parolingiz"
                autoComplete="current-password"
              />
              {needsCode ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-code"
                    className="text-foreground-secondary block text-sm font-medium"
                  >
                    Ilovadagi 6 xonali kod
                  </label>
                  <input
                    id="login-code"
                    autoFocus
                    autoComplete="one-time-code"
                    maxLength={8}
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="123456"
                    className="bg-surface text-foreground placeholder:text-foreground-secondary/50 border-border focus:border-primary focus:ring-primary/40 w-full rounded-xl border px-4 py-3 text-sm tracking-widest transition focus:ring-1 focus:outline-none"
                  />
                  <p className="text-foreground-secondary text-xs">
                    Telefoningiz yo‘qmi? Saqlab qo‘ygan zaxira kodlaringizdan birini kiriting.
                  </p>
                </div>
              ) : null}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onForgotPassword?.()}
                  className="text-primary hover:text-primary/80 text-xs font-medium"
                >
                  Parolni unutdingizmi?
                </button>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="bg-primary text-primary-foreground hover:bg-primary/90 h-12 w-full rounded-full px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? "Kirilmoqda..." : "Kirish"}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowEmailForm(true)}
              className="text-foreground-secondary hover:text-foreground flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors"
            >
              <Mail className="h-4 w-4" />
              Email va parol bilan kirish
            </button>
          )
        ) : null}
      </div>

      <p className="text-foreground-secondary mt-6 text-center text-sm">
        Hisobingiz yo‘qmi?{" "}
        <Link href={registerHref} className="text-primary hover:text-primary/80 font-semibold">
          Ro‘yxatdan o‘tish
        </Link>
      </p>

      <p className="text-foreground-secondary/70 mt-4 text-center text-xs">
        Davom etish orqali siz{" "}
        <Link href="/privacy" className="hover:text-foreground underline">
          foydalanish shartlariga
        </Link>{" "}
        rozilik bildirasiz.
      </p>
    </AuthCard>
  );
}
