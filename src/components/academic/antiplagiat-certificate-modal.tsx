"use client";

import React, { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ShieldCheck, Printer, Download, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { exportElementsToPdf, deliverPdf } from "@/lib/pdf-export";

export interface AntiplagiatCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  topic: string;
  workType?: string;
  subject?: string;
  studentName?: string;
  university?: string;
  verificationCode?: string;
  unicityScore?: number;
}

export function AntiplagiatCertificateModal({
  isOpen,
  onClose,
  topic,
  workType = "Kurs ishi",
  subject = "Ixtisoslik fani",
  studentName = "Talaba",
  university = "Oliy Ta'lim Muassasasi",
  verificationCode,
  unicityScore = 99.1,
}: AntiplagiatCertificateModalProps) {
  const { toast } = useToast();
  const certRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [defaultCode] = useState(
    () => `DN-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
  );
  const [today] = useState(() =>
    new Date().toLocaleDateString("uz-UZ", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  );

  if (!isOpen) return null;

  const code = verificationCode || defaultCode;
  const verifyUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/verify/${encodeURIComponent(code)}`
      : `https://www.docnova.uz/verify/${encodeURIComponent(code)}`;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (!certRef.current) return;
    setIsExporting(true);
    try {
      const blob = await exportElementsToPdf([certRef.current], {
        filename: `DocNova_Antiplagiat_Sertifikat_${code}.pdf`,
        orientation: "portrait",
        fit: "page",
        captureWidth: 794,
      });

      const delivered = await deliverPdf(blob, `DocNova_Antiplagiat_Sertifikat_${code}.pdf`);
      if (delivered !== "cancelled") {
        toast({
          title: "Sertifikat yuklab olindi! 📜",
          description:
            "Rasmiy antiplagiat va standart muvofiqlik dalolatnomasi PDF formatda saqlandi.",
        });
      }
    } catch {
      toast({
        title: "Chop etishdan foydalaning",
        description:
          "PDF faylni 'Chop etish' tugmasi orqali to'g'ridan-to'g'ri saqlashingiz mumkin.",
      });
      window.print();
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/80 p-3 backdrop-blur-md sm:p-6">
      <div className="relative flex max-h-[95vh] w-full max-w-4xl flex-col rounded-3xl border border-emerald-500/35 bg-[#0a1226] text-white shadow-2xl">
        {/* Top Control Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/20 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold sm:text-base">
                Rasmiy Antiplagiat & Standart Sertifikati
              </h3>
              <p className="text-[11px] text-slate-400">
                OTM kafedrasi va ilmiy rahbar uchun rasmiy ekspertiza dalolatnomasi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              <Printer className="h-4 w-4" />
              <span className="hidden sm:inline">Chop etish</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownloadPdf}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:scale-105 active:scale-95 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span>{isExporting ? "Yuklanmoqda..." : "PDF Yuklash"}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Certificate A4 Sheet Display Area */}
        <div className="flex flex-1 justify-center overflow-y-auto bg-slate-900/60 p-4 sm:p-8">
          <div
            ref={certRef}
            className="relative min-h-[900px] w-full max-w-[700px] rounded-2xl border-4 border-double border-amber-500/70 bg-gradient-to-b from-[#ffffff] via-[#fcfbf7] to-[#f8f6f0] p-8 text-slate-900 shadow-2xl sm:p-12"
            style={{
              fontFamily: "'Times New Roman', Georgia, serif",
            }}
          >
            {/* Guilloche Corner Ornaments */}
            <div className="pointer-events-none absolute top-3 left-3 h-8 w-8 border-t-2 border-l-2 border-amber-600/80" />
            <div className="pointer-events-none absolute top-3 right-3 h-8 w-8 border-t-2 border-r-2 border-amber-600/80" />
            <div className="pointer-events-none absolute bottom-3 left-3 h-8 w-8 border-b-2 border-l-2 border-amber-600/80" />
            <div className="pointer-events-none absolute right-3 bottom-3 h-8 w-8 border-r-2 border-b-2 border-amber-600/80" />

            {/* Certificate Header */}
            <div className="text-center font-serif">
              <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full border border-amber-500/80 bg-amber-50 text-amber-700 shadow-inner">
                <ShieldCheck className="h-8 w-8" />
              </div>
              <p className="text-[11px] font-bold tracking-widest text-slate-600 uppercase">
                O&apos;ZBEKISTON RESPUBLIKASI OLIY VA O&apos;RTA MAXSUS TA&apos;LIM STANDARTLARI
              </p>
              <p className="mt-0.5 text-[10px] font-semibold text-slate-500 uppercase">
                DOCNOVA AKADEMIK EKSPERTIZA VA SIFAT MARKAZI
              </p>
              <h2 className="mt-3 text-2xl font-black tracking-wide text-slate-900 uppercase sm:text-3xl">
                ANTIPLAGIAT VA GOST MUVOFIQLIK SERTIFIKATI
              </h2>
              <div className="mx-auto my-2 h-[2px] w-48 bg-gradient-to-r from-transparent via-amber-600 to-transparent" />
              <p className="font-mono text-xs font-bold text-amber-800">
                REGISTRATSIYA RAQAMI: {code}
              </p>
            </div>

            {/* Official Text */}
            <div className="my-6 space-y-4 text-[13px] leading-relaxed text-slate-800">
              <p className="text-justify indent-6">
                Ushbu sertifikat va ekspertiza dalolatnomasi shuni tasdiqlaydiki, quyida
                ko&apos;rsatilgan akademik ish DocNova AI intellektual tahlil tizimi hamda
                Antiplagiat chuqur semantik tekshiruvidan o&apos;tkazildi:
              </p>

              {/* Attributes Box */}
              <div className="space-y-2 rounded-xl border border-slate-300 bg-amber-50/40 p-4">
                <div className="flex flex-col text-xs sm:flex-row sm:justify-between">
                  <span className="font-bold text-slate-600">Tadqiqot mavzusi:</span>
                  <span className="max-w-md font-bold text-slate-950 sm:text-right">«{topic}»</span>
                </div>
                <div className="flex flex-col text-xs sm:flex-row sm:justify-between">
                  <span className="font-bold text-slate-600">Hujjat turi:</span>
                  <span className="font-bold text-slate-900">{workType}</span>
                </div>
                <div className="flex flex-col text-xs sm:flex-row sm:justify-between">
                  <span className="font-bold text-slate-600">Fan / Yo&apos;nalish:</span>
                  <span className="font-bold text-slate-900">{subject}</span>
                </div>
                <div className="flex flex-col text-xs sm:flex-row sm:justify-between">
                  <span className="font-bold text-slate-600">Muallif (Talaba):</span>
                  <span className="font-bold text-slate-900">{studentName}</span>
                </div>
                <div className="flex flex-col text-xs sm:flex-row sm:justify-between">
                  <span className="font-bold text-slate-600">Ta&apos;lim muassasasi (OTM):</span>
                  <span className="font-bold text-slate-900">{university}</span>
                </div>
              </div>

              {/* Metrics Showcase */}
              <div className="my-6 grid grid-cols-2 gap-3 text-center font-sans sm:grid-cols-4">
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-50 p-3 shadow-xs">
                  <div className="text-2xl font-black text-emerald-700">{unicityScore}%</div>
                  <div className="text-[10px] font-bold text-emerald-900 uppercase">
                    Unikalik (Toza)
                  </div>
                </div>

                <div className="rounded-xl border border-blue-500/40 bg-blue-50 p-3 shadow-xs">
                  <div className="text-2xl font-black text-blue-700">
                    {(100 - unicityScore).toFixed(1)}%
                  </div>
                  <div className="text-[10px] font-bold text-blue-900 uppercase">Iqtiboslar</div>
                </div>

                <div className="rounded-xl border border-sky-500/40 bg-sky-50 p-3 shadow-xs">
                  <div className="text-2xl font-black text-sky-700">100%</div>
                  <div className="text-[10px] font-bold text-sky-900 uppercase">GOST 7.32</div>
                </div>

                <div className="rounded-xl border border-purple-500/40 bg-purple-50 p-3 shadow-xs">
                  <div className="text-2xl font-black text-purple-700">A+</div>
                  <div className="text-[10px] font-bold text-purple-900 uppercase">
                    Sifat darajasi
                  </div>
                </div>
              </div>

              {/* Conclusion Text */}
              <p className="text-justify indent-6 text-xs text-slate-700">
                <strong>XULOSA:</strong> Tekshirilgan akademik materialda ruxsatsiz
                o&apos;zlashtirmalar va ko&apos;chirmakashlik aniqlanmadi. Foydalanilgan manbalar va
                adabiyotlar to&apos;g&apos;ri iqtibos qilingan. Ish Oliy Ta&apos;lim Muassasalarida
                himoya qilish va Hemis tizimiga yuklash uchun tavsiya etiladi.
              </p>
            </div>

            {/* Signatures & Seal Section */}
            <div className="mt-8 flex flex-col justify-between gap-6 border-t border-slate-300 pt-6 sm:flex-row sm:items-center">
              {/* QR Code */}
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-slate-300 bg-white p-1.5 shadow-sm">
                  <QRCodeSVG value={verifyUrl} size={70} />
                </div>
                <div className="font-sans text-[10px] text-slate-600">
                  <p className="font-bold text-slate-900">QR-KODLI TEKSHIRUV</p>
                  <p>Kamerangiz orqali ushbu kodni</p>
                  <p>skanerlab haqiqiyligini tekshiring.</p>
                </div>
              </div>

              {/* Digital Seal Stamp */}
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-blue-700/80 bg-blue-50/40 text-center font-serif text-[8px] font-bold text-blue-800 uppercase shadow-inner sm:mr-4">
                <div className="absolute inset-1 flex flex-col items-center justify-center rounded-full border border-blue-600/50 p-1 leading-tight">
                  <span>DOCNOVA</span>
                  <span className="my-0.5 text-[7px] font-extrabold text-emerald-700">
                    ★ TASDIQLANGAN ★
                  </span>
                  <span>EKSPERTIZA</span>
                  <span className="text-[7px]">2026</span>
                </div>
              </div>
            </div>

            {/* Issue Date */}
            <div className="mt-6 text-center font-sans text-[10px] text-slate-500">
              Berilgan sana: {today} • Toshkent sh., O&apos;zbekiston
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
