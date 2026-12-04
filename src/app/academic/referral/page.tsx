"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Gift, Copy, Check, Coins, Send, ArrowRight, CheckCircle2 } from "lucide-react";
import { StudentSubNav } from "@/components/academic/student-sub-nav";
import { useToast } from "@/hooks/use-toast";

export default function AcademicReferralPage() {
  const { status } = useSession();
  const { toast } = useToast();

  const [copied, setCopied] = useState(false);
  const [tokens, setTokens] = useState<number | null>(null);
  const [referralUrl, setReferralUrl] = useState<string>(
    "https://www.docnova.uz/register?ref=YOUR_CODE"
  );

  useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/user/referral")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.referralUrl) {
            setReferralUrl(data.referralUrl);
            setTokens(data.tokens);
          }
        })
        .catch(() => {});
    }
  }, [status]);

  const handleCopy = () => {
    if (status !== "authenticated") {
      toast({
        title: "Tizimga kiring 🔒",
        description: "Shaxsiy referal havolangizni olish uchun profilingizga kiring.",
        variant: "destructive",
      });
      return;
    }
    navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    toast({
      title: "Havola nusxalandi! 📋",
      description: "Kursdoshlaringiz va guruhlaringizga yuborishingiz mumkin.",
    });
    setTimeout(() => setCopied(false), 2500);
  };

  const shareText = encodeURIComponent(
    `Salom! DocNova orqali OTM talablari bo'yicha kurs ishi, mustaqil ish, referat va taqdimotlarni tayyorlash mumkin ekan. Ushbu maxsus havola orqali ro'yxatdan o'tsang, senga bepul bonus token beriladi: ${referralUrl}`
  );
  const telegramShareUrl = `https://t.me/share/url?url=${encodeURIComponent(referralUrl)}&text=${shareText}`;

  return (
    <div className="dark:bg-background min-h-screen bg-[#f8fafc] pb-20 text-slate-900 dark:text-white">
      <StudentSubNav />

      {/* Top Banner */}
      <div className="dark:bg-surface/70 border-b border-slate-200/80 bg-white/60 px-4 py-8 backdrop-blur-md sm:px-6 lg:px-8 dark:border-slate-800">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <Gift className="h-3.5 w-3.5" />
              <span>DocNova Referal va Do&apos;stlar Dasturi</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-4xl">
              Do&apos;stingizni taklif qiling va{" "}
              <span className="bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 bg-clip-text text-transparent">
                bepul token oling!
              </span>
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs text-slate-600 sm:text-sm dark:text-slate-300">
              Har bir ro&apos;yxatdan o&apos;tgan do&apos;stingiz uchun sizga +1 Token
              qo&apos;shiladi, do&apos;stingizga esa +1 bepul bonus token beriladi!
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 backdrop-blur-md">
            <Coins className="h-6 w-6 text-amber-500" />
            <div>
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Sizning balansingiz
              </div>
              <div className="text-lg font-black text-amber-600 dark:text-amber-400">
                {tokens !== null ? `${tokens} ta Token` : "3 ta bepul token"}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Main Referral Card */}
        <div className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-cyan-500/5 to-slate-900/10 p-6 shadow-2xl backdrop-blur-xl sm:p-10 dark:from-emerald-950/40 dark:via-slate-900/80 dark:to-[#04101e]/90">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent" />

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            {/* Left: How it works */}
            <div className="min-w-0 space-y-6 lg:col-span-7">
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                Qanday qilib bepul tokenlar yig&apos;iladi?
              </h2>

              <div className="space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500 font-bold text-white shadow-md shadow-emerald-500/30">
                    1
                  </div>
                  <div>
                    <h4 className="text-sm font-bold">Shaxsiy havolangizni ulashing</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Telegram guruhlar, kursdoshlar yoki do&apos;stlaringizga havolangizni
                      yuboring.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-500 font-bold text-white shadow-md shadow-cyan-500/30">
                    2
                  </div>
                  <div>
                    <h4 className="text-sm font-bold">
                      Do&apos;stingiz ro&apos;yxatdan o&apos;tadi
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Do&apos;stingiz sizning havolangiz orqali kirgani uchun darhol +1 ta bonus
                      token oladi.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500 font-bold text-white shadow-md shadow-amber-500/30">
                    3
                  </div>
                  <div>
                    <h4 className="text-sm font-bold">Sizga +1 ta Token avtomatik beriladi</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Cheklov yo&apos;q: 10 ta do&apos;stingiz kelsa — 10 ta bepul kurs ishi yoki
                      referat tayyorlashingiz mumkin!
                    </p>
                  </div>
                </div>
              </div>

              {/* Share Box */}
              <div className="space-y-3 pt-2">
                <label className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Sizning shaxsiy referal havolangiz
                </label>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="flex min-w-0 flex-1 items-center rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 font-mono text-xs text-slate-800 shadow-inner sm:text-sm dark:border-slate-700 dark:bg-slate-900/90 dark:text-emerald-300">
                    <span className="truncate" title={referralUrl}>
                      {referralUrl}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/30 transition hover:bg-emerald-500 active:scale-95 sm:text-sm"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>{copied ? "Nusxalandi!" : "Nusxalash"}</span>
                  </button>
                </div>

                <a
                  href={telegramShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-sky-400/40 bg-gradient-to-r from-sky-500 to-blue-600 px-5 py-3 text-xs font-bold text-white shadow-lg shadow-sky-500/30 transition hover:scale-[1.02] active:scale-95 sm:text-sm"
                >
                  <Send className="h-4 w-4" />
                  <span>Telegram guruhlarga yuborish (+1 Token olish)</span>
                </a>
              </div>
            </div>

            {/* Right: Visual 3D Showcase */}
            <div className="flex min-w-0 flex-col items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 text-center backdrop-blur-md lg:col-span-5">
              <div className="relative mb-4 flex h-24 w-24 items-center justify-center rounded-3xl border border-emerald-400/40 bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600 text-white shadow-2xl shadow-emerald-500/40">
                <Gift className="h-12 w-12 animate-pulse" />
                <span className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-slate-950 shadow-md">
                  +1
                </span>
              </div>

              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                Cheksiz Bepul Tokenlar!
              </h3>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                Guruhdoshingiz va kursdoshlaringizga foydali vositani tavsiya eting va o&apos;qish
                xarajatlaringizni 0 so&apos;mga tushiring.
              </p>

              <div className="mt-6 flex w-full flex-col gap-2 text-left text-xs">
                <div className="flex items-center gap-2 rounded-xl bg-white/70 p-2.5 shadow-sm dark:bg-slate-900/60">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>Hech qanday to&apos;lov talab etilmaydi</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white/70 p-2.5 shadow-sm dark:bg-slate-900/60">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>Tokenlar muddatsiz (kuyib ketmaydi)</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white/70 p-2.5 shadow-sm dark:bg-slate-900/60">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>Har bir yangi do&apos;st uchun avtomatik qo&apos;shiladi</span>
                </div>
              </div>

              <div className="mt-6 w-full border-t border-slate-200 pt-4 dark:border-slate-800">
                <Link
                  href="/academic"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:underline dark:text-sky-400"
                >
                  <span>Talabalar markaziga qaytish</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
