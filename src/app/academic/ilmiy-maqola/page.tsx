"use client";

import { useRouter } from "next/navigation";

import React, { useState, useRef, useMemo } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import {
  Sparkles,
  Loader2,
  FileDown,
  Printer,
  Copy,
  Check,
  Award,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { StudentSubNav } from "@/components/academic/student-sub-nav";
import { useToast } from "@/hooks/use-toast";
import { downloadAcademicDocx } from "@/lib/docx-download-client";
import { AntiplagiatCertificateModal } from "@/components/academic/antiplagiat-certificate-modal";
import { QuickTokenModal } from "@/components/academic/quick-token-modal";

const JOURNAL_STANDARDS = [
  "OAK (Oliy Attestatsiya Komissiyasi) jurnallari",
  "Scopus & Web of Science (IMRAD xalqaro formati)",
  "Xalqaro & Respublika Konferensiya Tezisi (2-4 bet)",
  "Magistrlik & PhD ilmiy maqolasi",
];

export default function ScientificArticlePage() {
  const router = useRouter();
  const { toast } = useToast();
  const resultRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    standard: JOURNAL_STANDARDS[0],
    subject: "Iqtisodiyot va boshqaruv",
    topic:
      "Raqamli iqtisodiyot sharoitida tijorat banklari transformatsiyasi va uning istiqbollari",
    studentName: "Dotsent Qodirov Sh.A.",
    teacherName: "prof. Alimov N.B.",
    university: "O'zbekiston Milliy Universiteti",
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isDownloadingDocx, setIsDownloadingDocx] = useState(false);
  const [showCertificate, setShowCertificate] = useState(false);
  const [isTokenModalOpen, setIsTokenModalOpen] = useState(false);

  const renderedMarkdown = useMemo(
    () => (result ? <ReactMarkdown>{result}</ReactMarkdown> : null),
    [result]
  );

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.topic.trim()) {
      toast({
        title: "Mavzuni kiriting",
        description: "Ilmiy maqola mavzusi kiritilishi shart.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/ai/academic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate-scientific-article",
          ...formData,
          prepType: formData.standard,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401 || data.requireLogin) {
          toast({
            title: "Tizimga kirish zarur 🔒",
            description: "Ilmiy maqola generatsiya qilish uchun profilingizga kiring.",
            variant: "destructive",
          });
          router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
          return;
        }

        if (res.status === 403 || data.requireUpgrade) {
          setIsTokenModalOpen(true);
          toast({
            title: "Token yetarli emas ⚠️",
            description:
              "Ilmiy maqola tayyorlash uchun token sotib oling yoki do'stingizni taklif qiling.",
            variant: "destructive",
          });
          return;
        }

        throw new Error(data.error || "Maqola yaratishda xatolik yuz berdi");
      }

      setResult(data.result);
      toast({
        title: "Ilmiy maqola tayyor! 🔬",
        description: "OAK va IMRAD standartlariga muvofiq to'liq shakllantirildi.",
      });

      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err: unknown) {
      toast({
        title: "Xatolik yuz berdi",
        description: (err as Error).message || "Qayta urinib ko'ring.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(result);
    setCopied(true);
    toast({ title: "Nusxalandi!", description: "Maqola matni xotiraga olindi." });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadWord = async () => {
    if (!result) return;
    setIsDownloadingDocx(true);
    try {
      const exported = await downloadAcademicDocx({
        topic: formData.topic,
        markdownContent: result,
        workType: "Ilmiy maqola (OAK / Scopus)",
        subject: formData.subject,
        university: formData.university,
        studentName: formData.studentName,
        teacherName: formData.teacherName,
        year: "2026",
      });

      if (exported.deliveryMethod !== "cancelled") {
        toast({
          title: "Word (.docx) yuklab olindi! 📄",
          description: "OAK standarti bo'yicha ilmiy maqola saqlandi.",
        });
      }
    } catch {
      toast({
        title: "Yuklashda xatolik",
        description: "Iltimos qayta urinib ko'ring.",
        variant: "destructive",
      });
    } finally {
      setIsDownloadingDocx(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="dark:bg-background min-h-screen bg-[#f8fafc] pb-20 text-slate-900 dark:text-white">
      <StudentSubNav />

      {/* Top Banner */}
      <div className="dark:bg-surface/70 border-b border-slate-200/80 bg-white/60 px-4 py-8 backdrop-blur-md sm:px-6 lg:px-8 dark:border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-purple-500/35 bg-purple-500/10 px-3.5 py-1 text-xs font-bold text-purple-600 dark:text-purple-400">
              <Award className="h-3.5 w-3.5" />
              <span>OAK, Scopus & Web of Science 2026</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-4xl">
              OAK va Scopus{" "}
              <span className="bg-gradient-to-r from-purple-400 via-pink-500 to-indigo-500 bg-clip-text text-transparent">
                Ilmiy Maqola Generator
              </span>
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs text-slate-600 sm:text-sm dark:text-slate-300">
              Magistrlar, doktorantlar va ilmiy izlanuvchilar uchun 3 tildagi annotatsiya
              (Abstract), IMRAD strukturasi, qiyosiy jadvallar va GOST adabiyotlar ro&apos;yxati
              bilan to&apos;liq ilmiy maqolalar.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Form */}
          <div className="dark:bg-surface/85 rounded-3xl border border-slate-200/90 bg-white/90 p-6 shadow-xl backdrop-blur-xl lg:col-span-5 dark:border-purple-500/20">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold sm:text-lg">
              <Sparkles className="h-5 w-5 text-purple-400" />
              <span>Maqola Parametrlari</span>
            </h2>

            <form onSubmit={handleGenerate} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                  Jurnal standarti / Formati
                </label>
                <select
                  name="standard"
                  value={formData.standard}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-medium focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {JOURNAL_STANDARDS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                  Fan / Ixtisoslik yo&apos;nalishi
                </label>
                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                  Maqola mavzusi
                </label>
                <textarea
                  rows={3}
                  name="topic"
                  value={formData.topic}
                  onChange={handleChange}
                  placeholder="Masalan: Raqamli bank xizmatlari samaradorligini baholash..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                    Muallif (F.I.SH. va Ilmiy unvon)
                  </label>
                  <input
                    type="text"
                    name="studentName"
                    value={formData.studentName}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                    Ilmiy rahbar / Maslahatchi
                  </label>
                  <input
                    type="text"
                    name="teacherName"
                    value={formData.teacherName}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                  Muassasa / OTM nomi
                </label>
                <input
                  type="text"
                  name="university"
                  value={formData.university}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 py-3.5 text-xs font-bold text-white shadow-lg shadow-purple-600/30 transition hover:scale-[1.01] active:scale-98 disabled:opacity-50 sm:text-sm"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Ilmiy maqola yozilmoqda (IMRAD)...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Ilmiy Maqola Yaratish (1 Token)</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right: Live A4 Preview & Actions */}
          <div ref={resultRef} className="lg:col-span-7">
            {result ? (
              <div className="space-y-4">
                {/* Action Bar */}
                <div className="dark:bg-surface/85 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-500/30 bg-white/80 p-4 shadow-lg backdrop-blur-xl dark:border-purple-500/20">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isDownloadingDocx}
                      onClick={handleDownloadWord}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-500 disabled:opacity-50"
                    >
                      <FileDown className="h-4 w-4" />
                      <span>{isDownloadingDocx ? "Yuklanmoqda..." : "Word (.docx)"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePrint}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Printer className="h-4 w-4" />
                      <span>Chop etish</span>
                    </button>

                    <Link
                      href="/academic/titul-generator"
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/10 px-3.5 py-2 text-xs font-bold text-sky-400 shadow-sm transition hover:bg-sky-500/20"
                    >
                      <FileCheck2 className="h-4 w-4" />
                      <span>🎓 Titul</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => setShowCertificate(true)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-400 shadow-sm transition hover:bg-emerald-500/20"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>📜 Sertifikat</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    <span>{copied ? "Nusxalandi" : "Nusxalash"}</span>
                  </button>
                </div>

                {/* A4 Sheet Render */}
                <div
                  className="dark:bg-surface rounded-2xl border border-slate-300 bg-white p-8 text-slate-900 shadow-2xl sm:p-12 dark:border-slate-800 dark:text-slate-100"
                  style={{
                    fontFamily: "'Times New Roman', Georgia, serif",
                    lineHeight: 1.6,
                  }}
                >
                  <div className="prose prose-slate dark:prose-invert max-w-none text-xs sm:text-sm">
                    {renderedMarkdown}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[450px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-800">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-400">
                  <Award className="h-8 w-8" />
                </div>
                <h3 className="text-base font-bold sm:text-lg">
                  Ilmiy maqola strukturasi bu yerda ko&apos;rinadi
                </h3>
                <p className="mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400">
                  Mavzuni kiriting va «Ilmiy Maqola Yaratish» tugmasini bosing. AI OAK va Scopus
                  talablari bo&apos;yicha IMRAD formatidagi to&apos;liq maqolani shakllantirib
                  beradi.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Token Modal */}
      <QuickTokenModal
        isOpen={isTokenModalOpen}
        onClose={() => setIsTokenModalOpen(false)}
        customTitle="Ilmiy Maqola Tokeni ⚡"
        customMessage="Ilmiy maqola yaratish uchun hisobingizda token yetarli emas. Sahifani tark etmasdan onlayn to'lov orqali to'ldiring."
      />

      {/* Antiplagiat Certificate Modal */}
      <AntiplagiatCertificateModal
        isOpen={showCertificate}
        onClose={() => setShowCertificate(false)}
        topic={formData.topic}
        workType="Ilmiy maqola (OAK / Scopus)"
        subject={formData.subject}
        studentName={formData.studentName}
        university={formData.university}
      />
    </div>
  );
}
