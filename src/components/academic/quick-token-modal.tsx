"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Coins,
  CreditCard,
  ShieldCheck,
  ArrowRight,
  X,
  Gift,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ACADEMIC_TOKEN_PACKS, TokenPack } from "@/lib/billing/token-packs";

interface QuickTokenModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  customTitle?: string;
  customMessage?: string;
}

export function QuickTokenModal({
  isOpen,
  onClose,
  customTitle,
  customMessage,
}: QuickTokenModalProps) {
  const { toast } = useToast();

  const presets = ACADEMIC_TOKEN_PACKS.slice(0, 3); // 1, 3, 5 packs
  const [selectedPack, setSelectedPack] = useState<TokenPack>(presets[1] || presets[0]); // default 5 tokens
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const handlePay = async () => {
    setIsProcessing(true);
    try {
      const res = await fetch("/api/checkout/payx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "payx",
          tokenPackId: selectedPack.id,
          returnUrl: `${window.location.href}${window.location.href.includes("?") ? "&" : "?"}token_topup=success`,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "To'lov havolasini yaratishda xatolik yuz berdi.");
      }

      const targetUrl = data.pay_url || data.paymentUrl || data.url;
      if (targetUrl) {
        window.location.href = targetUrl;
      } else {
        throw new Error("To'lov havolasi olinmadi.");
      }
    } catch (err) {
      toast({
        title: "To'lovda xatolik",
        description:
          err instanceof Error
            ? err.message
            : "Qayta urinib ko'ring yoki /academic/tokens sahifasiga o'ting.",
        variant: "destructive",
      });
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-lg rounded-3xl border border-amber-500/35 bg-[#070e24] p-6 text-white shadow-2xl sm:p-8">
        {/* Top close */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-400/40 bg-gradient-to-br from-amber-400 via-orange-500 to-yellow-600 text-slate-950 shadow-md shadow-amber-500/30">
            <Coins className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold sm:text-xl">
              {customTitle || "Akademik Tokenlarni To'ldirish"}
            </h3>
            <p className="text-xs text-slate-300">
              {customMessage || "Sahifadan chiqmasdan 10 soniyada PayX orqali to'ldiring"}
            </p>
          </div>
        </div>

        {/* 3 Packs Options */}
        <div className="my-5 space-y-2.5">
          {presets.map((pack) => {
            const isSelected = selectedPack.id === pack.id;
            return (
              <div
                key={pack.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedPack(pack)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedPack(pack);
                  }
                }}
                className={`flex cursor-pointer items-center justify-between rounded-2xl border p-3.5 transition-all ${
                  isSelected
                    ? "border-amber-400/80 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-transparent shadow-lg shadow-amber-500/10"
                    : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                      isSelected
                        ? "border-amber-400 bg-amber-400 text-slate-950"
                        : "border-slate-600"
                    }`}
                  >
                    {isSelected && <CheckCircle2 className="h-4 w-4" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">{pack.tokens} ta Token</span>
                      {pack.badge && (
                        <span className="rounded-full border border-amber-400/30 bg-amber-400/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
                          {pack.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">{pack.subtitle}</p>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-sm font-black text-amber-300">
                    {pack.amountUzs.toLocaleString("uz-UZ")} so&apos;m
                  </div>
                  <div className="text-[10px] text-slate-400">{pack.pricePerTokenLabel}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* PayX Action Button */}
        <div className="space-y-3">
          <button
            type="button"
            disabled={isProcessing}
            onClick={handlePay}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-500 py-3.5 text-xs font-black text-slate-950 shadow-lg shadow-amber-500/30 transition hover:scale-[1.01] active:scale-98 disabled:opacity-50 sm:text-sm"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>To&apos;lov havolasi ochilmoqda...</span>
              </>
            ) : (
              <>
                <CreditCard className="h-4 w-4" />
                <span>
                  PayX bilan xarid qilish ({selectedPack.amountUzs.toLocaleString("uz-UZ")}{" "}
                  so&apos;m)
                </span>
              </>
            )}
          </button>

          {/* Referral Free Token Option */}
          <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
            <div className="flex items-center gap-2">
              <Gift className="h-4 w-4 shrink-0 text-emerald-400" />
              <span className="text-emerald-300">Pul to&apos;lashni xohlamaysizmi?</span>
            </div>
            <Link
              href="/academic/referral"
              onClick={onClose}
              className="flex items-center gap-1 font-bold text-emerald-400 hover:underline"
            >
              <span>+1 Bepul token olish</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* Security badges */}
        <div className="mt-4 flex items-center justify-center gap-4 text-[11px] text-slate-400">
          <div className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
            <span>PayX Xavfsiz to&apos;lov</span>
          </div>
          <span>•</span>
          <span>Uzcard / Humo / Visa</span>
        </div>
      </div>
    </div>
  );
}
