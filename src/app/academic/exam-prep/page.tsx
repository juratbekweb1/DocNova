"use client";

import { useRouter } from "next/navigation";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import {
  CheckSquare,
  Sparkles,
  Loader2,
  FileDown,
  Copy,
  Check,
  Printer,
  HelpCircle,
  BookOpen,
  Presentation,
  Plus,
  Minus,
  FileImage,
} from "lucide-react";
import { StudentSubNav } from "@/components/academic/student-sub-nav";
import { useToast } from "@/hooks/use-toast";
import { SecureFileUploadZone } from "@/components/ui/secure-file-upload-zone";
import { UrlImageModeSync } from "@/components/academic/creation-mode-selector";
import { ImageTopicParser } from "@/components/academic/image-topic-parser";
import { formatImageTopicsTemplateContext } from "@/lib/academic/topic-fidelity";
import { downloadAcademicDocx } from "@/lib/docx-download-client";
import { QuickTokenModal } from "@/components/academic/quick-token-modal";

export default function AcademicExamPrepPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    subject: "",
    topic: "",
    prepType: "Bilet savollari va to'liq yechimlar",
    templateText: "",
    length: "3-5 bet",
  });
  const [image, setImage] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string>("");

  const handleImageSelect = (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImage(reader.result as string);
      setImageFileName(file.name);
      setFormData((prev) => ({ ...prev, topic: "" }));
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImage(null);
    setImageFileName("");
  };
  const [showImageParser, setShowImageParser] = useState(false);
  const [isTokenModalOpen, setIsTokenModalOpen] = useState(false);
  const imageParserRef = useRef<HTMLDivElement>(null);
  const resultPreviewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const openAndScroll = () => {
      setShowImageParser(true);
      window.setTimeout(() => {
        imageParserRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
      }, 60);
    };
    const handleUrlModeChange = (event: Event) => {
      const customEvent = event as CustomEvent<{ mode?: string | null }>;
      const nextMode =
        customEvent.detail && "mode" in customEvent.detail
          ? customEvent.detail.mode
          : new URLSearchParams(window.location.search).get("mode");
      if (nextMode === "image") {
        openAndScroll();
      } else if (customEvent.detail?.mode === null) {
        setShowImageParser(false);
      }
    };
    const handlePopState = () => {
      if (new URLSearchParams(window.location.search).get("mode") === "image") {
        openAndScroll();
      }
    };
    window.addEventListener("docnova:url-mode-change", handleUrlModeChange);
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("docnova:url-mode-change", handleUrlModeChange);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [slidesCount, setSlidesCount] = useState<number>(12);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.subject.trim() || (!image && !formData.topic.trim())) {
      toast({
        title: "Maydonlarni to'ldiring",
        description: "Fan nomi va mavzu (yoki rasm) kiritilishi kerak.",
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
          action: "generate-exam-prep",
          ...formData,
          topic: image ? "" : formData.topic,
          image: image || undefined,
          pageCount: formData.length,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401 || data.requireLogin) {
          toast({
            title: "Tizimga kirish zarur 🔒",
            description:
              "Imtihon materiallarini tayyorlash uchun profilingizga kiring yoki ro'yxatdan o'ting.",
            variant: "destructive",
          });
          router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
          return;
        }
        if (res.status === 403 || data.requireUpgrade) {
          toast({
            title: "Oylik limitingiz tugadi ⚠️",
            description:
              data.upgradeMessage || "Ko'proq foydalanish uchun Pro yoki Premium tarifga o'ting.",
            variant: "destructive",
          });
          setIsTokenModalOpen(true);
          return;
        }
        throw new Error(data.error || "Material tuzishda xatolik yuz berdi");
      }

      setResult(data.result);
      toast({
        title: "Imtihon materiali tayyor!",
        description: "Bilet savollari va testlar muvaffaqiyatli shakllantirildi.",
      });
    } catch (err: unknown) {
      const e = err as Error;
      toast({
        title: "Xatolik yuz berdi",
        description: e.message || "Iltimos, qayta urinib ko'ring.",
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
    toast({ title: "Nusxalandi!", description: "Matn xotiraga olindi." });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadDoc = async () => {
    if (!result) return;
    const cleanImageTitle = imageFileName ? imageFileName.replace(/\.[^/.]+$/, "") : "";
    const cleanTopic = (formData.topic || cleanImageTitle || "Imtihon savollari").trim();

    try {
      const exported = await downloadAcademicDocx({
        topic: cleanTopic,
        markdownContent: result,
        workType: formData.prepType || "Imtihon tayyorlash",
        subject: formData.subject || "Fan",
        language: "uz",
      });
      if (exported.deliveryMethod !== "cancelled") {
        toast({
          title: "Word (.docx) yuklab olindi! 📄",
          description: "Imtihon tayyorgarlik matni standart .docx formatida saqlandi.",
        });
        return;
      }
    } catch {
      // Fallback to client-side doc blob
    }

    const safeTopic =
      cleanTopic
        .slice(0, 40)
        .replace(/['`\u2018\u2019\u02BB\u02BC]/g, "")
        .replace(/[^a-zA-Z0-9\u0400-\u04FF_-]+/g, "_")
        .replace(/^_+|_+$/g, "") || "Imtihon";
    const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><title>${cleanTopic}</title>
    <style>
      body { font-family: 'Calibri', sans-serif; font-size: 12pt; line-height: 1.4; margin: 20mm; }
      h1 { font-size: 16pt; color: #1e293b; font-weight: bold; border-bottom: 2px solid #0ea5e9; padding-bottom: 6px; }
      h2 { font-size: 13pt; color: #0f172a; font-weight: bold; margin-top: 15px; }
      p { margin-bottom: 10px; }
    </style></head><body>`;
    const footer = "</body></html>";
    const formattedBody = result
      .replace(/^# (.*$)/gim, "<h1>$1</h1>")
      .replace(/^## (.*$)/gim, "<h2>$1</h2>")
      .replace(/^### (.*$)/gim, "<h3>$1</h3>")
      .replace(/\n\n/g, "</p><p>");

    const blob = new Blob([header + "<p>" + formattedBody + "</p>" + footer], {
      type: "application/msword",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Imtihon_${safeTopic}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-background text-foreground min-h-screen pb-20">
      <StudentSubNav activeTab="exam-prep" />

      {/* Top Banner */}
      <div className="border-border bg-surface/30 border-b px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-400">
              <CheckSquare className="h-3.5 w-3.5" />
              <span>Hemis ON / YN & Oraliq Nazoratlar</span>
            </div>
            <h1 className="text-foreground text-2xl font-extrabold sm:text-3xl">
              Hemis va Oraliq nazorat{" "}
              <span className="bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                (Test & Bilet Yechuvchi AI)
              </span>
            </h1>
            <p className="text-foreground-secondary mt-1 max-w-2xl text-xs sm:text-sm">
              Hemis tizimi oraliq (ON) va yakuniy (YN) nazoratlari, test savollari (MCQ) yechimi,
              bilet savollarining to&apos;liq yozma javoblari hamda kamera orqali tezkor AI test
              yechish.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Form */}
          <div className="border-border bg-surface rounded-2xl border p-6 shadow-sm lg:col-span-5">
            <h2 className="text-foreground mb-4 flex items-center gap-2 text-lg font-bold">
              <BookOpen className="h-5 w-5 text-purple-400" />
              Imtihon talablari
            </h2>

            <form onSubmit={handleGenerate} className="space-y-4">
              <div className="flex flex-col gap-2.5 rounded-xl border border-sky-500/30 bg-sky-500/5 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <p className="text-foreground text-xs font-bold">
                    Bilet yoki savollar rasmi bormi?
                  </p>
                  <p className="text-foreground-muted text-[11px]">
                    Galereyadan rasm tashlang va har bir mavzuga nechta bet yozilishini tanlang.
                  </p>
                </div>
                <label
                  htmlFor="image-upload-input"
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setShowImageParser(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setShowImageParser(true);
                      const inputEl = document.getElementById(
                        "image-upload-input"
                      ) as HTMLInputElement | null;
                      inputEl?.click();
                    }
                  }}
                  className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-sky-600"
                >
                  <FileImage className="h-3.5 w-3.5 shrink-0" />
                  <span>Rasm tashlash</span>
                </label>
              </div>

              <div
                ref={imageParserRef}
                className={showImageParser ? "block" : "sr-only"}
                aria-hidden={!showImageParser}
              >
                <Suspense fallback={null}>
                  <UrlImageModeSync />
                </Suspense>
                <ImageTopicParser
                  workType="general"
                  accentColor="blue"
                  defaultPagesPerTopic="3-4"
                  subjectHint={formData.subject}
                  onImageSelected={() => setShowImageParser(true)}
                  onImageMetadataDetected={(meta) => {
                    setFormData((prev) => ({
                      ...prev,
                      subject: prev.subject.trim() ? prev.subject : meta.subject || prev.subject,
                    }));
                  }}
                  onImageFileSelected={(dataUrl, name) => {
                    setImage(dataUrl);
                    if (name) setImageFileName(name);
                  }}
                  onImageCleared={handleClearImage}
                  onApplyTopicsToForm={(topics) => {
                    if (topics.length === 0) return;
                    handleClearImage();
                    setFormData((prev) => ({
                      ...prev,
                      topic: topics[0].title || prev.topic,
                      length: topics[0].pageCount ? `${topics[0].pageCount} bet` : prev.length,
                      templateText: formatImageTopicsTemplateContext(topics, {
                        subject: prev.subject,
                      }),
                    }));
                    toast({
                      title: "Rasmdan savollar yuklandi!",
                      description: `${topics.length} ta mavzu/savol shaklga joylashtirildi.`,
                    });
                  }}
                  onWorksGenerated={(works) => {
                    if (works.length === 0) return;
                    handleClearImage();
                    const combined = works
                      .map((w, idx) => `# ${idx + 1}. ${w.title}\n\n${w.content}`)
                      .join("\n\n---\n\n");
                    const distinctPages = new Set(
                      works.map((w) => w.pageCount).filter((v): v is string => Boolean(v))
                    );
                    const syncedLength =
                      distinctPages.size === 1
                        ? `${Array.from(distinctPages)[0]} bet`
                        : works[0]?.pageCount
                          ? `${works[0].pageCount} bet`
                          : undefined;
                    setResult(combined);
                    setFormData((prev) => ({
                      ...prev,
                      topic: works[0]?.title?.trim() || prev.topic,
                      length: syncedLength || prev.length,
                      templateText: formatImageTopicsTemplateContext(
                        works.map((w) => ({
                          title: w.title,
                          content: "",
                          pageCount: w.pageCount,
                        })),
                        { subject: prev.subject }
                      ),
                    }));
                    toast({
                      title: "Rasmdan bilet javoblari tayyorlandi!",
                      description: `${works.length} ta mavzu bo'yicha materiallar ko'rish oynasida tayyor.`,
                    });
                    if (typeof window !== "undefined") {
                      window.setTimeout(() => {
                        resultPreviewRef.current?.scrollIntoView?.({
                          behavior: "smooth",
                          block: "start",
                        });
                      }, 80);
                    }
                  }}
                  compact
                />
              </div>

              <div>
                <label className="text-foreground-secondary mb-1 block text-xs font-semibold">
                  Fan nomi *
                </label>
                <input
                  type="text"
                  name="subject"
                  required
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="Masalan: Axborot xavfsizligi, Oliy matematika..."
                  className="border-border bg-background text-foreground w-full rounded-xl border px-3.5 py-2.5 text-xs focus:border-purple-400 focus:outline-none sm:text-sm"
                />
              </div>

              {/* Rasm biriktirish maydoni */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-foreground-secondary block text-xs font-semibold">
                    Savollar rasmi (Ixtiyoriy — biletlar, konspekt yoki savollar ro&apos;yxati)
                  </label>
                  {image && (
                    <button
                      type="button"
                      onClick={handleClearImage}
                      className="text-xs font-semibold text-rose-400 transition hover:text-rose-300"
                    >
                      Rasmni tozalash
                    </button>
                  )}
                </div>
                {image ? (
                  <div className="flex items-center justify-between rounded-xl border border-purple-500/40 bg-purple-500/10 p-3">
                    <div className="flex items-center gap-2.5">
                      <FileImage className="h-5 w-5 shrink-0 text-purple-400" />
                      <div className="text-xs">
                        <p className="text-foreground max-w-[200px] truncate font-semibold sm:max-w-xs">
                          {imageFileName || "Mavzular rasmi biriktirildi"}
                        </p>
                        <p className="text-[11px] font-medium text-purple-400">
                          Rasmdagi har bir mavzu va savol avtomatik o&apos;qiladi va yoritiladi
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearImage}
                      className="border-border/80 bg-background/80 text-foreground-secondary rounded-lg border px-2.5 py-1 text-xs font-semibold transition hover:bg-rose-500/10 hover:text-rose-400"
                    >
                      O&apos;chirish
                    </button>
                  </div>
                ) : (
                  <label className="border-border bg-surface-elevated/40 flex cursor-pointer items-center justify-between rounded-xl border border-dashed px-3.5 py-2.5 transition hover:border-purple-500/60 hover:bg-purple-500/5">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageSelect(file);
                      }}
                      className="sr-only"
                      id="exam-image-upload-input"
                    />
                    <div className="flex items-center gap-2">
                      <FileImage className="h-4 w-4 shrink-0 text-purple-400" />
                      <span className="text-foreground-secondary text-xs">
                        Galereyadan savollar rasmini yuklash
                      </span>
                    </div>
                    <span className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 text-xs font-bold text-purple-400">
                      Rasm tanlash
                    </span>
                  </label>
                )}
              </div>

              {/* Case A: No Image Uploaded -> Show Topic input */}
              {/* Case B: Image IS Uploaded -> Hide Topic input */}
              {!image && (
                <div>
                  <label className="text-foreground-secondary mb-1 block text-xs font-semibold">
                    Mavzu yoki savollar ro&apos;yxati *
                  </label>
                  <input
                    type="text"
                    name="topic"
                    required
                    value={formData.topic}
                    onChange={handleChange}
                    placeholder="Masalan: Kriptografiya asoslari va RSA algoritmi..."
                    className="border-border bg-background text-foreground w-full rounded-xl border px-3.5 py-2.5 text-xs focus:border-purple-400 focus:outline-none sm:text-sm"
                  />
                </div>
              )}

              <div>
                <label className="text-foreground-secondary mb-1 block text-xs font-semibold">
                  Tayyorgarlik rejimi
                </label>
                <select
                  name="prepType"
                  value={formData.prepType}
                  onChange={handleChange}
                  className="border-border bg-background text-foreground w-full rounded-xl border px-3.5 py-2.5 text-xs focus:border-purple-400 focus:outline-none sm:text-sm"
                >
                  <option value="Hemis Oraliq Nazorat (ON) — Variantli testlar (MCQ) va to'g'ri javob izohlari">
                    Hemis Oraliq Nazorat (ON) — Testlar (MCQ) va to&apos;g&apos;ri javob izohlari
                  </option>
                  <option value="Hemis Yakuniy Nazorat (YN) — Bilet savollari va to'liq yozma javoblar">
                    Hemis Yakuniy Nazorat (YN) — Bilet savollari va to&apos;liq yozma javoblar
                  </option>
                  <option value="Kamera yoki Rasm orqali test savollarini tezkor yechish (Instant AI Solver)">
                    Kamera / Rasm orqali test savollarini yechish (Instant AI Solver)
                  </option>
                  <option value="Bilet savollari va to'liq yechimlar">
                    Bilet savollari va to&apos;liq yozma javoblar
                  </option>
                  <option value="Variantli Testlar (MCQ 10 ta)">
                    Variantli Testlar (MCQ 10 ta savol + to&apos;g&apos;ri javob izohi)
                  </option>
                  <option value="Tezkor shpargalka va qisqa konspekt">
                    Tezkor shpargalka, formulalar va qisqa konspekt
                  </option>
                </select>
              </div>

              <div>
                <label className="text-foreground-secondary mb-1 block text-xs font-semibold">
                  {image
                    ? "Rasmdagi har bir mavzu uchun necha betdan yozilsin? (Pages per topic in the image)"
                    : "Kutilayotgan hajm (Nechta bet yozilsin?)"}
                </label>
                <div className="mb-1.5 flex flex-wrap gap-1.5">
                  {["2-3 bet", "3-5 bet", "8 bet", "10 bet", "15 bet"].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, length: cnt }))}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all ${
                        formData.length === cnt
                          ? "border-purple-500 bg-purple-600 text-white shadow-xs"
                          : "border-border bg-background text-foreground-secondary hover:text-foreground"
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  name="length"
                  value={formData.length}
                  onChange={handleChange}
                  placeholder="Masalan: 5 bet, 12 bet..."
                  className="border-border bg-background text-foreground w-full rounded-xl border px-3.5 py-2 text-xs focus:border-purple-400 focus:outline-none sm:text-sm"
                />
              </div>

              {/* Namuna Fayli Yuklash */}
              <div>
                <label className="text-foreground-secondary mb-1 block text-xs font-semibold">
                  Imtihon savollari yoki konspekt fayli (Ixtiyoriy)
                </label>
                <SecureFileUploadZone
                  onTextExtracted={(text, fileName) => {
                    setFormData((prev) => ({
                      ...prev,
                      templateText: text,
                      topic: prev.topic || fileName.replace(/\.[^/.]+$/, "").replace(/_/g, " "),
                    }));
                  }}
                  onClear={() => setFormData((prev) => ({ ...prev, templateText: "" }))}
                  title="Bilet savollari yoki konspektni yuklash (.txt, .docx, .pdf)"
                  description="Fayldagi savollar va mavzular bo'yicha to'liq test va yechimlar tayyorlanadi."
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-3.5 text-xs font-bold text-white shadow-lg shadow-purple-600/20 transition-all hover:scale-[1.01] hover:bg-purple-500 disabled:opacity-50 sm:text-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Materiallar tayyorlanmoqda...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Imtihon materiallarini yaratish</span>
                  </>
                )}
              </button>

              {/* IMTIHON SLAYDLARI: FOYDALANUVCHI O'ZI XOHLAGANCHA SLAYD QO'SHADI */}
              <div className="mt-4 space-y-2.5 rounded-xl border border-purple-500/30 bg-purple-500/5 p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Presentation className="h-4 w-4 text-purple-400" />
                    <span className="text-foreground text-xs font-bold">
                      Imtihon ko&apos;rgazmali slaydlari (PPTX)
                    </span>
                  </div>
                  <span className="text-xs font-bold text-purple-400">{slidesCount} ta slayd</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-foreground-secondary text-[11px]">Slayd soni:</span>
                    <button
                      type="button"
                      onClick={() => setSlidesCount((prev) => Math.max(1, prev - 1))}
                      className="border-border bg-background hover:bg-surface-elevated flex h-7 w-7 cursor-pointer items-center justify-center rounded border text-xs font-bold"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={slidesCount}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!isNaN(val)) setSlidesCount(Math.min(100, Math.max(1, val)));
                      }}
                      className="border-border bg-background text-foreground h-7 w-14 rounded border text-center text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => setSlidesCount((prev) => Math.min(100, prev + 1))}
                      className="border-border bg-background hover:bg-surface-elevated flex h-7 w-7 cursor-pointer items-center justify-center rounded border text-xs font-bold"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="flex max-w-full flex-wrap items-center gap-1">
                    {[8, 12, 20, 30, 50, 100].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setSlidesCount(cnt)}
                        className={`cursor-pointer rounded border px-2 py-0.5 text-[10px] ${
                          slidesCount === cnt
                            ? "border-purple-600 bg-purple-600 font-bold text-white"
                            : "bg-background border-border text-foreground hover:bg-surface-elevated"
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <Link
                  href={`/academic/presentation?topic=${encodeURIComponent(
                    formData.topic || formData.subject || "Imtihon savollari"
                  )}&slides=${slidesCount}&type=exam`}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-purple-500/40 bg-purple-600/20 px-3 py-2 text-xs font-bold text-purple-300 transition-all hover:bg-purple-600/30"
                >
                  <Presentation className="h-3.5 w-3.5" />
                  <span>{slidesCount} ta slaydli imtihon ko&apos;rgazmasi yaratish →</span>
                </Link>
              </div>
            </form>
            {result && (
              <button
                type="button"
                onClick={() =>
                  resultPreviewRef.current?.scrollIntoView?.({
                    behavior: "smooth",
                    block: "start",
                  })
                }
                className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-500 lg:hidden"
              >
                <span>Tayyor natijaga o&apos;tish ↓</span>
              </button>
            )}
          </div>

          {/* Right Preview */}
          <div ref={resultPreviewRef} className="flex flex-col lg:col-span-7">
            {result ? (
              <div className="space-y-4">
                {/* Cross-Sell Slides Banner */}
                <Link
                  href={`/academic/presentation?topic=${encodeURIComponent(
                    formData.topic || formData.subject
                  )}&slides=${slidesCount}&type=exam`}
                  className="group flex items-center justify-between rounded-xl border border-purple-500/40 bg-gradient-to-r from-purple-500/15 via-pink-500/10 to-transparent p-3.5 transition-all hover:border-purple-500/70"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-purple-500/20 p-2 text-purple-400">
                      <Presentation className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-foreground flex items-center gap-2 text-xs font-bold sm:text-sm">
                        <span>
                          Biletlar va savollar bo&apos;yicha slaydlar (PPTX) tayyorlaysizmi?
                        </span>
                        <span className="rounded bg-purple-500/20 px-2 py-0.5 text-[10px] font-semibold text-purple-300">
                          {slidesCount} ta slayd
                        </span>
                      </div>
                      <div className="text-foreground-secondary text-[11px]">
                        Vizual xotira va taqdimot uchun savol-javobli slaydlar
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-bold text-purple-400 transition-transform group-hover:translate-x-1">
                    <span>Slaydlar yaratish</span>
                    <span>→</span>
                  </div>
                </Link>

                <div className="border-border bg-surface flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
                  <div className="text-foreground text-xs font-semibold">
                    📄 Imtihon materiallari tayyor
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopy}
                      className="border-border bg-surface-elevated text-foreground hover:bg-border/60 flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copied ? "Nusxalandi" : "Nusxa"}</span>
                    </button>
                    <button
                      onClick={handleDownloadDoc}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-purple-500"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      <span>Word (.doc) yuklash</span>
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="border-border bg-surface-elevated text-foreground hover:bg-border/60 flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Chop etish</span>
                    </button>
                  </div>
                </div>

                <div className="border-border bg-surface max-h-[800px] overflow-y-auto rounded-2xl border p-6 text-xs leading-relaxed shadow-xl sm:p-8 sm:text-sm">
                  <div className="prose prose-invert text-foreground max-w-none">
                    <ReactMarkdown>{result}</ReactMarkdown>
                  </div>
                </div>
              </div>
            ) : (
              <div className="border-border bg-surface/40 flex min-h-[400px] flex-col items-center justify-center space-y-3 rounded-2xl border border-dashed p-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-400">
                  <HelpCircle className="h-7 w-7" />
                </div>
                <h3 className="text-foreground text-base font-bold">
                  Imtihon savollari va javoblari shu yerda ko&apos;rinadi
                </h3>
                <p className="text-foreground-secondary max-w-md text-xs sm:text-sm">
                  Fan va mavzuni kiriting. AI imtihonda tushishi mumkin bo&apos;lgan asosiy bilet
                  savollarini va to&apos;liq tushuntirishli yechimlarini tuzib beradi.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* In-Generator Quick Token Top-up Modal */}
      <QuickTokenModal
        isOpen={isTokenModalOpen}
        onClose={() => setIsTokenModalOpen(false)}
        customTitle="Imtihon va Test Tokeni ⚡"
        customMessage="Imtihon savol-javoblarini shakllantirish uchun tokeningiz yetarli emas. Sahifadan chiqmasdan onlayn to'lov orqali to'ldiring."
      />
    </div>
  );
}
