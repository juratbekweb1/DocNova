"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldCheck,
  CheckCircle,
  XCircle,
  AlertCircle,
  Lightbulb,
  RefreshCw,
  FileText,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import type { ResumeAnalysis } from "@/lib/ai/resume-analysis";

type CheckError = "login" | "text" | "limit" | "notResume" | "busy" | "failed" | "offline";
type Level = "high" | "medium" | "low";

const level = (score: number): Level => (score >= 75 ? "high" : score >= 50 ? "medium" : "low");
const LEVEL_COLORS: Record<Level, string> = {
  high: "text-emerald-400",
  medium: "text-amber-400",
  low: "text-red-400",
};

/** The text waits here while the visitor signs in. */
const PENDING_TEXT = "docnova_ats_text";

const COPY = {
  uz: {
    levels: { high: "Yaxshi", medium: "O‘rta", low: "Past" },
    parts: { keywords: "Kalit so‘zlar", structure: "Tuzilish", completeness: "To‘liqlik" },
    note: "Bu AI bahosi. Har bir kompaniyaning tizimi boshqacha baholashi mumkin.",
    found: "Topildi",
    missing: "Yetishmaydi",
    openBuilder: "CV yaratuvchini ochish",
    signIn: "Kirish",
    plans: "Tariflar",
    errors: {
      login: "Rezyumeni tekshirish uchun hisobingizga kiring. Matningiz shu yerda saqlanib turadi.",
      text: "Matn juda qisqa yoki juda uzun. Rezyumeni to‘liq joylashtiring.",
      limit: "Bu oylik limitingiz tugadi. Davom etish uchun tarifingizni oshiring.",
      notResume: "Bu matn rezyumega o‘xshamaydi. Limitingiz sarflanmadi.",
      busy: "Hozir so‘rovlar ko‘p. Bir ozdan keyin qayta urinib ko‘ring.",
      failed: "AI hozir javob bermadi. Limitingiz sarflanmadi, qayta urinib ko‘ring.",
      offline: "Internet aloqasi uzildi. Qayta urinib ko‘ring.",
    },
  },
  ru: {
    levels: { high: "Хорошо", medium: "Средне", low: "Слабо" },
    parts: { keywords: "Ключевые слова", structure: "Структура", completeness: "Полнота" },
    note: "Это оценка ИИ. Система каждой компании может оценить иначе.",
    found: "Найдено",
    missing: "Не хватает",
    openBuilder: "Открыть конструктор резюме",
    signIn: "Войти",
    plans: "Тарифы",
    errors: {
      login: "Войдите в аккаунт, чтобы проверить резюме. Ваш текст сохранится здесь.",
      text: "Текст слишком короткий или слишком длинный. Вставьте резюме целиком.",
      limit: "Лимит на этот месяц исчерпан. Чтобы продолжить, смените тариф.",
      notResume: "Этот текст не похож на резюме. Лимит не потрачен.",
      busy: "Сейчас много запросов. Попробуйте чуть позже.",
      failed: "ИИ сейчас не ответил. Лимит не потрачен, попробуйте ещё раз.",
      offline: "Нет связи с интернетом. Попробуйте ещё раз.",
    },
  },
  en: {
    levels: { high: "Good", medium: "Average", low: "Weak" },
    parts: { keywords: "Keywords", structure: "Structure", completeness: "Completeness" },
    note: "This is an AI estimate. Each company’s system may score differently.",
    found: "Found",
    missing: "Missing",
    openBuilder: "Open the CV builder",
    signIn: "Sign in",
    plans: "Plans",
    errors: {
      login: "Sign in to check your resume. Your text will stay here.",
      text: "The text is too short or too long. Paste the whole resume.",
      limit: "You have used this month’s limit. Upgrade your plan to continue.",
      notResume: "This text does not look like a resume. Your limit was not used.",
      busy: "There are too many requests right now. Try again shortly.",
      failed: "The AI did not answer. Your limit was not used, so please try again.",
      offline: "You are offline. Check the connection and try again.",
    },
  },
  tr: {
    levels: { high: "İyi", medium: "Orta", low: "Zayıf" },
    parts: { keywords: "Anahtar kelimeler", structure: "Yapı", completeness: "Eksiksizlik" },
    note: "Bu bir yapay zekâ değerlendirmesidir. Her şirketin sistemi farklı puanlayabilir.",
    found: "Bulundu",
    missing: "Eksik",
    openBuilder: "Özgeçmiş oluşturucuyu aç",
    signIn: "Giriş yap",
    plans: "Tarifeler",
    errors: {
      login: "Özgeçmişinizi kontrol etmek için giriş yapın. Metniniz burada kalacak.",
      text: "Metin çok kısa veya çok uzun. Özgeçmişin tamamını yapıştırın.",
      limit: "Bu ayki limitiniz doldu. Devam etmek için tarifenizi yükseltin.",
      notResume: "Bu metin özgeçmişe benzemiyor. Limitiniz kullanılmadı.",
      busy: "Şu anda çok fazla istek var. Biraz sonra tekrar deneyin.",
      failed: "Yapay zekâ yanıt vermedi. Limitiniz kullanılmadı, tekrar deneyin.",
      offline: "İnternet bağlantısı yok. Tekrar deneyin.",
    },
  },
};

function CircularProgress({
  score,
  size = 140,
  label,
}: {
  score: number;
  size?: number;
  label: string;
}) {
  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius;
  const [animated, setAnimated] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(score), 100);
    return () => clearTimeout(timer);
  }, [score]);

  const strokeDash = (animated / 100) * circumference;
  const color = score < 50 ? "#ef4444" : score < 75 ? "#f59e0b" : "#22c55e";

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - strokeDash}
          style={{
            transition: "stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)",
            filter: `drop-shadow(0 0 8px ${color}60)`,
          }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-foreground text-3xl font-bold">{animated}</span>
        <span className="text-xs font-medium" style={{ color }}>
          {label}
        </span>
      </div>
    </div>
  );
}

export default function ATSFormattingPage() {
  const { t, lang } = useLanguage();

  const getLocalizedData = () => {
    switch (lang) {
      case "uz":
        return {
          sampleResume: `Jon Smit - Dastur muhandisi\n\nTajriba:\nTechCorp da Dasturchi (2021-2024)\n- React yordamida veb ilovalar qildim\n- Ma'lumotlar bazasi so'rovlari ustida ishladim\n- Xatolarni tuzatdim va kod yozdim\n- Uchrashuvlarda qatnashdim va hisobot berdim\n\nTa'lim:\nBS Kompyuter fanlari, Davlat universiteti 2021\n\nKo'nikmalar: JavaScript, HTML, CSS, Git`,
        };
      case "ru":
        return {
          sampleResume: `Джон Смит - Инженер-программист\n\nОпыт:\nРазработчик ПО в TechCorp (2021-2024)\n- Создавал веб-приложения с использованием React\n- Работал над запросами к базе данных\n- Исправлял ошибки и писал код\n- Посещал встречи и давал отчеты\n\nОбразование:\nБакалавр компьютерных наук, Государственный университет 2021\n\nНавыки: JavaScript, HTML, CSS, Git`,
        };
      case "tr":
        return {
          sampleResume: `John Smith - Yazılım Mühendisi\n\nDeneyim:\nTechCorp'ta Yazılım Geliştirici (2021-2024)\n- React kullanarak web uygulamaları oluşturdu\n- Veritabanı sorguları üzerinde çalıştı\n- Hataları düzeltti ve kod yazdı\n- Toplantılara katıldı ve güncellemeler verdi\n\nEğitim:\nBS Bilgisayar Bilimleri, Eyalet Üniversitesi 2021\n\nBeceriler: JavaScript, HTML, CSS, Git`,
        };
      case "en":
      default:
        return {
          sampleResume: `John Smith - Software Engineer\n\nExperience:\nSoftware Developer at TechCorp (2021-2024)\n- Built web applications using React\n- Worked on database queries\n- Fixed bugs and wrote code\n- Attended meetings and gave updates\n\nEducation:\nBS Computer Science, State University 2021\n\nSkills: JavaScript, HTML, CSS, Git`,
        };
    }
  };

  const { sampleResume } = getLocalizedData();
  const copy = COPY[lang as keyof typeof COPY] ?? COPY.uz;
  const [resumeText, setResumeText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [error, setError] = useState<CheckError | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = sessionStorage.getItem(PENDING_TEXT);
        if (!saved) return;
        sessionStorage.removeItem(PENDING_TEXT);
        setResumeText(saved);
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleCheck = async () => {
    if (!resumeText.trim()) return;
    setIsLoading(true);
    setAnalysis(null);
    setError(null);

    try {
      const res = await fetch("/api/ai/ats-analyzer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, lang }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && typeof data?.overallScore === "number") {
        setAnalysis(data);
        return;
      }
      const reasons: Record<number, CheckError> = {
        400: "text",
        401: "login",
        403: "limit",
        422: "notResume",
        429: "busy",
      };
      const reason = reasons[res.status] ?? "failed";
      if (reason === "login") {
        try {
          sessionStorage.setItem(PENDING_TEXT, resumeText);
        } catch {}
      }
      setError(reason);
    } catch {
      setError("offline");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSample = () => {
    setResumeText(sampleResume);
    setAnalysis(null);
    setError(null);
  };

  const handleReset = () => {
    setResumeText("");
    setAnalysis(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-transparent pb-20">
      {/* Hero */}
      <div className="border-border relative overflow-hidden border-b">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute top-0 left-1/3 h-64 w-64 rounded-full bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.18)_0%,transparent_70%)]" />
        </div>
        <div className="relative mx-auto max-w-7xl px-6 py-12 sm:px-8">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-gradient-to-br from-violet-500/20 to-purple-500/10">
              <ShieldCheck className="h-6 w-6 text-violet-400" />
            </div>
            <div>
              <div className="text-xs font-semibold tracking-widest text-violet-400 uppercase">
                {t.atsFeature}
              </div>
              <h1 className="text-foreground text-2xl font-bold">{t.atsTitle}</h1>
            </div>
          </div>
          <p className="text-foreground-secondary max-w-2xl">{t.atsDesc}</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-10 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Input */}
          <div className="border-border bg-surface-elevated rounded-2xl border p-6 backdrop-blur-sm">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-violet-400" />
                <span className="text-foreground text-sm font-semibold">{t.pasteResume}</span>
              </div>
              <button
                onClick={handleSample}
                className="border-border text-foreground-secondary hover:text-foreground rounded-lg border px-3 py-1.5 text-xs transition-colors hover:border-white/20"
              >
                {t.useSample}
              </button>
            </div>
            <textarea
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder={t.atsPlaceholder}
              rows={14}
              className="border-border bg-surface-elevated text-foreground w-full resize-none rounded-xl border px-4 py-3 text-sm placeholder-slate-500 focus:border-violet-400/50 focus:ring-1 focus:ring-violet-400/30 focus:outline-none"
            />
            <div className="mt-4 flex gap-3">
              <button
                onClick={handleCheck}
                disabled={!resumeText.trim() || isLoading}
                className="text-foreground flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 py-2.5 text-sm font-semibold shadow-lg shadow-violet-500/30 transition-all hover:from-violet-400 hover:to-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 animate-spin" /> {t.analyzing}
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4" /> {t.checkATS}
                  </span>
                )}
              </button>
              <button
                onClick={handleReset}
                className="border-border text-foreground-secondary hover:text-foreground rounded-xl border px-4 py-2.5 text-sm transition-colors"
              >
                {t.reset}
              </button>
            </div>
          </div>

          {/* Results */}
          <div>
            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-400"
              >
                {copy.errors[error]}
                {error === "login" && (
                  <Link
                    href="/login?callbackUrl=/features/ats-formatting"
                    className="ml-2 font-bold underline"
                  >
                    {copy.signIn}
                  </Link>
                )}
                {error === "limit" && (
                  <Link href="/pricing" className="ml-2 font-bold underline">
                    {copy.plans}
                  </Link>
                )}
              </div>
            )}

            {!analysis && !error && !isLoading && (
              <div className="border-border bg-surface-elevated/40 flex h-full min-h-[300px] flex-col items-center justify-center rounded-2xl border p-8 text-center">
                <div className="border-border bg-surface-elevated mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border">
                  <ShieldCheck className="text-foreground-secondary h-8 w-8" />
                </div>
                <p className="text-foreground-secondary text-sm">{t.atsWaiting}</p>
              </div>
            )}

            {isLoading && (
              <div className="border-border bg-surface-elevated flex h-full min-h-[300px] flex-col items-center justify-center gap-4 rounded-2xl border">
                <RefreshCw className="h-10 w-10 animate-spin text-violet-400" />
                <p className="text-foreground-secondary text-sm">{t.atsAnalyzing}</p>
              </div>
            )}

            <AnimatePresence>
              {analysis && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  {/* Score card */}
                  <div className="border-border bg-surface-elevated rounded-2xl border p-6 backdrop-blur-sm">
                    <div className="flex items-center gap-6">
                      <CircularProgress
                        score={analysis.overallScore}
                        label={copy.levels[level(analysis.overallScore)]}
                      />
                      <div>
                        <div className="text-foreground-secondary mb-1 text-xs font-semibold tracking-widest uppercase">
                          {t.atsScore}
                        </div>
                        <div
                          className={`text-2xl font-bold ${LEVEL_COLORS[level(analysis.overallScore)]}`}
                        >
                          {copy.levels[level(analysis.overallScore)]}
                        </div>
                        <p className="text-foreground-secondary mt-2 text-sm">{analysis.summary}</p>
                        <p className="text-foreground-secondary mt-3 text-xs">
                          {copy.parts.keywords}: {analysis.keywordScore} · {copy.parts.structure}:{" "}
                          {analysis.formatScore} · {copy.parts.completeness}:{" "}
                          {analysis.completenessScore}
                        </p>
                        <p className="text-foreground-secondary mt-1 text-xs">{copy.note}</p>
                      </div>
                    </div>
                    <div className="border-border mt-5 flex justify-end border-t pt-4">
                      <Link
                        href="/cv-builder?tab=editor"
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-violet-500/20 transition-opacity hover:opacity-95"
                      >
                        {copy.openBuilder} &rarr;
                      </Link>
                    </div>
                  </div>

                  {/* Keywords */}
                  <div className="border-border bg-surface-elevated rounded-2xl border p-5 backdrop-blur-sm">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-foreground text-sm font-semibold">{t.keywordAnalysis}</h3>
                      <span className="text-foreground-secondary text-xs">
                        {copy.found}: {analysis.foundKeywords.length} · {copy.missing}:{" "}
                        {analysis.missingKeywords.length}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[
                        ...analysis.foundKeywords.map((word) => ({ word, found: true })),
                        ...analysis.missingKeywords.map((word) => ({ word, found: false })),
                      ].map((kw) => (
                        <span
                          key={kw.word}
                          className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                            kw.found
                              ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                              : "border-red-400/30 bg-red-400/10 text-red-300"
                          }`}
                        >
                          {kw.found ? (
                            <CheckCircle className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {kw.word}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Issues */}
                  {analysis.criticalFixes.length > 0 && (
                    <div className="rounded-2xl border border-red-500/15 bg-red-500/5 p-5">
                      <h3 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                        <XCircle className="h-4 w-4 text-red-400" /> {t.issuesFound} (
                        {analysis.criticalFixes.length})
                      </h3>
                      <div className="space-y-2">
                        {analysis.criticalFixes.map((issue, i) => (
                          <div key={i} className="flex gap-2.5 text-sm text-slate-300">
                            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-400" />
                            {issue}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Suggestions */}
                  {analysis.improvementSuggestions.length > 0 && (
                    <div className="border-primary/15 bg-primary/5 rounded-2xl border p-5">
                      <h3 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                        <Lightbulb className="text-primary h-4 w-4" /> {t.suggestions}
                      </h3>
                      <div className="space-y-2">
                        {analysis.improvementSuggestions.map((s, i) => (
                          <div key={i} className="flex gap-2.5 text-sm text-slate-300">
                            <CheckCircle className="text-primary mt-0.5 h-4 w-4 flex-shrink-0" />
                            {s}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
