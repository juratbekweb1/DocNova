"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  Brain,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Zap,
  Lightbulb,
  ChevronRight,
} from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";

type WriterAction = "improve" | "fix";
type WriterError = "login" | "limit" | "busy" | "failed" | "offline";

const COPY = {
  uz: {
    fix: "Imlo va grammatikani tuzatish",
    login: "AI’dan foydalanish uchun hisobingizga kiring.",
    loginLink: "Kirish",
    limit: "Bu oylik limitingiz tugadi. Davom etish uchun tarifingizni oshiring.",
    limitLink: "Tariflar",
    busy: "Hozir so‘rovlar ko‘p. Bir ozdan keyin qayta urinib ko‘ring.",
    failed: "AI hozir javob bermadi. Limitingiz sarflanmadi, qayta urinib ko‘ring.",
    offline: "Internet aloqasi uzildi. Qayta urinib ko‘ring.",
  },
  ru: {
    fix: "Исправить орфографию и грамматику",
    login: "Войдите в аккаунт, чтобы пользоваться ИИ.",
    loginLink: "Войти",
    limit: "Лимит на этот месяц исчерпан. Чтобы продолжить, смените тариф.",
    limitLink: "Тарифы",
    busy: "Сейчас много запросов. Попробуйте чуть позже.",
    failed: "ИИ сейчас не ответил. Лимит не потрачен, попробуйте ещё раз.",
    offline: "Нет связи с интернетом. Попробуйте ещё раз.",
  },
  en: {
    fix: "Fix spelling and grammar",
    login: "Sign in to use the AI.",
    loginLink: "Sign in",
    limit: "You have used this month’s limit. Upgrade your plan to continue.",
    limitLink: "Plans",
    busy: "There are too many requests right now. Try again shortly.",
    failed: "The AI did not answer. Your limit was not used, so please try again.",
    offline: "You are offline. Check the connection and try again.",
  },
  tr: {
    fix: "Yazım ve dil bilgisini düzelt",
    login: "Yapay zekâyı kullanmak için giriş yapın.",
    loginLink: "Giriş yap",
    limit: "Bu ayki limitiniz doldu. Devam etmek için tarifenizi yükseltin.",
    limitLink: "Tarifeler",
    busy: "Şu anda çok fazla istek var. Biraz sonra tekrar deneyin.",
    failed: "Yapay zekâ yanıt vermedi. Limitiniz kullanılmadı, tekrar deneyin.",
    offline: "İnternet bağlantısı yok. Tekrar deneyin.",
  },
};

const ERROR_LINKS: Partial<Record<WriterError, string>> = {
  login: "/login?callbackUrl=/features/ai-writing",
  limit: "/pricing",
};

export default function AIWritingPage() {
  const { t, lang } = useLanguage();
  const copy = COPY[lang as keyof typeof COPY] ?? COPY.uz;

  const getLocalizedData = () => {
    switch (lang) {
      case "uz":
        return {
          examples: [
            {
              label: "Dastur muhandisi",
              input:
                "backend ustida ishladim, xatolarni tuzatdim, deploymentga yordam berdim, testlar yozdim",
              jobTitle: "Katta Dastur muhandisi",
            },
            {
              label: "Mahsulot menejeri",
              input:
                "mahsulot rejasini boshqardim, mijozlar bilan gaplashdim, muhandislar jamoasi bilan ishladim, xususiyatlarni ishga tushirdim",
              jobTitle: "Mahsulot menejeri",
            },
            {
              label: "Dizayner",
              input:
                "dizaynlar qildim, figma bilan ishladim, foydalanuvchi tadqiqotini qildim, ilova ko'rinishini yaxshiladim",
              jobTitle: "UX Dizayner",
            },
            {
              label: "Ma'lumotlar tahlilchisi",
              input:
                "ma'lumotlarni tahlil qildim, dashbordlar qildim, sql so'rovlarini yozdim, natijalarni jamoaga ko'rsatdim",
              jobTitle: "Ma'lumotlar tahlilchisi",
            },
            {
              label: "Marketing",
              input:
                "ijtimoiy tarmoqlarni yuritdim, kontent yozdim, kampaniyalarni boshqardim, obunachilar sonini oshirdim",
              jobTitle: "Marketing menejeri",
            },
          ],
          tips: [
            "Ta'siringizni miqdoriy baholash uchun raqamlar va foizlardan foydalaning",
            "Har bir bandni kuchli harakat fe'li bilan boshlang",
            "Faqat faoliyatga emas, natijalarga e'tibor qarating",
            "Bandlarni qisqa tuting — maksimal 1-2 qator",
            "Tilni ish ta'rifi kalit so'zlariga moslashtiring",
          ],
        };
      case "ru":
        return {
          examples: [
            {
              label: "Инженер-программист",
              input:
                "работал над бэкендом, исправлял ошибки, помогал с развертыванием, писал тесты",
              jobTitle: "Старший инженер-программист",
            },
            {
              label: "Менеджер по продукту",
              input:
                "управлял дорожной картой продукта, общался с клиентами, работал с командой инженеров, запускал функции",
              jobTitle: "Менеджер по продукту",
            },
            {
              label: "Дизайнер",
              input:
                "создавал дизайн, работал с figma, проводил исследования пользователей, улучшал внешний вид приложения",
              jobTitle: "UX Дизайнер",
            },
            {
              label: "Аналитик данных",
              input:
                "анализировал данные, создавал дашборды, писал sql запросы, представлял результаты команде",
              jobTitle: "Аналитик данных",
            },
            {
              label: "Маркетинг",
              input:
                "вел соцсети, писал контент, управлял кампаниями, увеличивал количество подписчиков",
              jobTitle: "Менеджер по маркетингу",
            },
          ],
          tips: [
            "Используйте цифры и проценты для количественной оценки вашего влияния",
            "Начинайте каждый пункт с сильного глагола действия",
            "Сосредоточьтесь на результатах, а не только на действиях",
            "Делайте пункты краткими — максимум 1-2 строки",
            "Адаптируйте язык к ключевым словам в описании вакансии",
          ],
        };
      case "tr":
        return {
          examples: [
            {
              label: "Yazılım Mühendisi",
              input:
                "arka uçta çalıştım, hataları düzelttim, dağıtıma yardım ettim, bazı testler yazdım",
              jobTitle: "Kıdemli Yazılım Mühendisi",
            },
            {
              label: "Ürün Yöneticisi",
              input:
                "ürün yol haritasını yönettim, müşterilerle konuştum, mühendislik ekibiyle çalıştım, özellikler başlattım",
              jobTitle: "Ürün Yöneticisi",
            },
            {
              label: "Tasarımcı",
              input:
                "tasarımlar yaptım, figma ile çalıştım, kullanıcı araştırması yaptım, uygulamanın görünümünü iyileştirdim",
              jobTitle: "UX Tasarımcısı",
            },
            {
              label: "Veri Analisti",
              input:
                "verileri analiz ettim, panolar yaptım, sql sorguları yazdım, bulguları ekibe sundum",
              jobTitle: "Veri Analisti",
            },
            {
              label: "Pazarlama",
              input:
                "sosyal medyayı yönettim, içerik yazdım, kampanyaları yönettim, takipçi sayısını artırdım",
              jobTitle: "Pazarlama Yöneticisi",
            },
          ],
          tips: [
            "Etkinizi ölçmek için sayılar ve yüzdeler kullanın",
            "Her bir maddeye güçlü bir eylem fiili ile başlayın",
            "Sadece etkinliklere değil, sonuçlara odaklanın",
            "Maddeleri kısa tutun — en fazla 1-2 satır",
            "Dili iş tanımı anahtar kelimeleriyle eşleşecek şekilde uyarlayın",
          ],
        };
      case "en":
      default:
        return {
          examples: [
            {
              label: "Software Engineer",
              input:
                "worked on backend stuff, fixed bugs, helped with deployment, wrote some tests",
              jobTitle: "Senior Software Engineer",
            },
            {
              label: "Product Manager",
              input:
                "managed product roadmap, talked to customers, worked with engineering team, launched features",
              jobTitle: "Product Manager",
            },
            {
              label: "Designer",
              input: "made designs, worked with figma, did user research, improved app look",
              jobTitle: "UX Designer",
            },
            {
              label: "Data Analyst",
              input:
                "analyzed data, made dashboards, wrote sql queries, presented findings to team",
              jobTitle: "Data Analyst",
            },
            {
              label: "Marketing",
              input: "ran social media, wrote content, managed campaigns, grew follower count",
              jobTitle: "Marketing Manager",
            },
          ],
          tips: [
            "Use numbers and percentages to quantify your impact",
            "Start each bullet with a strong action verb",
            "Focus on outcomes, not just activities",
            "Keep bullets concise — 1-2 lines maximum",
            "Tailor language to match the job description keywords",
          ],
        };
    }
  };

  const { examples, tips } = getLocalizedData();
  const [input, setInput] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [output, setOutput] = useState<string[]>([]);
  const [displayedOutput, setDisplayedOutput] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [activeExample, setActiveExample] = useState<number | null>(null);
  const [streamIndex, setStreamIndex] = useState(0);
  const [error, setError] = useState<WriterError | null>(null);
  const [doneAction, setDoneAction] = useState<WriterAction>("improve");

  const handleImprove = async (action: WriterAction = "improve") => {
    if (!input.trim()) return;

    setIsLoading(true);
    setError(null);
    setOutput([]);
    setDisplayedOutput([]);
    setStreamIndex(0);

    try {
      const res = await fetch("/api/ai/writer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: input,
          action,
          jobTitle,
          format: action === "improve" ? "bullets" : undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      const result = typeof data?.result === "string" ? data.result.trim() : "";
      if (!res.ok || !result) {
        const reasons: Record<number, WriterError> = { 401: "login", 403: "limit", 429: "busy" };
        setError(reasons[res.status] ?? "failed");
        return;
      }

      setDoneAction(action);
      // A corrected text is shown exactly as it came back; only resume notes become bullets.
      setOutput(
        action === "fix"
          ? [result]
          : result
              .split("\n")
              .map((line: string) => line.trim().replace(/^[•\-*]\s*/, ""))
              .filter(Boolean)
              .map((line: string) => `• ${line}`)
      );
    } catch {
      setError("offline");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (output.length > 0 && streamIndex < output.length) {
      const timer = setTimeout(() => {
        setDisplayedOutput((prev) => [...prev, output[streamIndex]]);
        setStreamIndex((prev) => prev + 1);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [output, streamIndex]);

  const handleCopy = () => {
    navigator.clipboard.writeText(displayedOutput.join("\n"));
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleExample = (idx: number) => {
    setActiveExample(idx);
    setError(null);
    setInput(examples[idx].input);
    setJobTitle(examples[idx].jobTitle);
    setOutput([]);
    setDisplayedOutput([]);
  };

  const wordCount = input.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="pb-20">
      {/* Hero */}
      <div className="border-border relative overflow-hidden border-b">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute top-0 left-1/4 h-72 w-72 rounded-full bg-[radial-gradient(circle_at_center,rgba(14,165,233,0.18)_0%,transparent_70%)]" />
          <div className="absolute right-1/4 bottom-0 h-72 w-72 rounded-full bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.18)_0%,transparent_70%)]" />
        </div>
        <div className="relative mx-auto max-w-7xl px-6 py-12 sm:px-8">
          <div className="mb-4 flex items-center gap-3">
            <div className="from-primary/20 border-primary/30 flex h-12 w-12 items-center justify-center rounded-2xl border bg-gradient-to-br to-sky-500/10">
              <Brain className="text-primary h-6 w-6" />
            </div>
            <div>
              <div className="text-primary text-xs font-semibold tracking-widest uppercase">
                {t.aiFeature}
              </div>
              <h1 className="text-foreground text-2xl font-bold">{t.aiWritingTitle}</h1>
            </div>
          </div>
          <p className="text-foreground-secondary max-w-2xl">{t.aiWritingDesc}</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-10 sm:px-8">
        {/* Example presets */}
        <div className="mb-8">
          <p className="text-foreground-secondary mb-3 text-xs font-semibold tracking-widest uppercase">
            {t.tryExample}
          </p>
          <div className="flex flex-wrap gap-2">
            {examples.map((ex, i) => (
              <button
                key={ex.label}
                onClick={() => handleExample(i)}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-all ${
                  activeExample === i
                    ? "border-primary/60 bg-primary/15 text-primary"
                    : "border-border bg-surface text-foreground-secondary hover:border-border hover:text-foreground"
                }`}
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-[1.2fr_1.5fr_300px]">
          {/* Input */}
          <div className="space-y-4">
            <div className="border-border bg-surface-elevated rounded-2xl border p-5 backdrop-blur-sm">
              <label className="text-foreground mb-2 block text-sm font-semibold">
                {t.jobTitle}
              </label>
              <input
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Senior Software Engineer"
                className="border-border bg-surface-elevated text-foreground focus:border-primary/50 focus:ring-primary/30 w-full rounded-xl border px-4 py-2.5 text-sm placeholder-slate-500 focus:ring-1 focus:outline-none"
              />
            </div>
            <div className="border-border bg-surface-elevated rounded-2xl border p-5 backdrop-blur-sm">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-foreground text-sm font-semibold">{t.roughNotes}</label>
                <span className="text-foreground-secondary text-xs">
                  {wordCount} {t.words}
                </span>
              </div>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste your rough experience notes here... e.g. 'worked on backend, fixed bugs, helped with deployments'"
                rows={8}
                className="border-border bg-surface-elevated text-foreground focus:border-primary/50 focus:ring-primary/30 w-full resize-none rounded-xl border px-4 py-3 text-sm placeholder-slate-500 focus:ring-1 focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => handleImprove("improve")}
                  disabled={!input.trim() || isLoading}
                  className="premium-button from-primary text-foreground shadow-primary/30 hover:from-primary flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r to-blue-600 py-2.5 text-sm font-semibold shadow-lg transition-all hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" /> {t.improving}
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4" /> {t.improveWithAI}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => handleImprove("fix")}
                  disabled={!input.trim() || isLoading}
                  className="flex items-center justify-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-sm font-semibold text-sky-300 transition-all hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Check className="h-4 w-4" /> {copy.fix}
                </button>
                <button
                  onClick={() => {
                    setInput("");
                    setError(null);
                    setOutput([]);
                    setDisplayedOutput([]);
                    setActiveExample(null);
                  }}
                  className="border-border text-foreground-secondary hover:border-border hover:text-foreground rounded-xl border px-3 py-2.5 text-sm transition-colors"
                >
                  {t.clear}
                </button>
              </div>
            </div>
          </div>

          {/* Output */}
          <div className="border-border bg-surface-elevated rounded-2xl border p-5 backdrop-blur-sm">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="text-primary h-4 w-4" />
                <span className="text-foreground text-sm font-semibold">{t.aiOutput}</span>
                {displayedOutput.length > 0 && doneAction === "improve" && (
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-400">
                    {t.stronger}
                  </span>
                )}
              </div>
              {displayedOutput.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopy}
                    className="border-border text-foreground-secondary hover:border-border hover:text-foreground flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors"
                  >
                    {isCopied ? (
                      <span className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-emerald-400" /> {t.copied}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <Copy className="h-3.5 w-3.5" /> 1-bosishda nusxalash
                      </span>
                    )}
                  </button>
                  <Link
                    href="/cv-builder?tab=editor"
                    onClick={() => {
                      try {
                        localStorage.setItem(
                          "docnova_prefilled_bullet",
                          JSON.stringify({ role: jobTitle, text: displayedOutput.join("\n") })
                        );
                      } catch {}
                    }}
                    className="flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/30"
                  >
                    CV Builder&apos;da qo&apos;llash &rarr;
                  </Link>
                </div>
              )}
            </div>

            {isLoading && (
              <div className="flex flex-col gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="bg-surface-elevated h-12 animate-pulse rounded-xl"
                    style={{ width: `${85 - i * 5}%` }}
                  />
                ))}
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-400"
              >
                {copy[error]}
                {ERROR_LINKS[error] && (
                  <Link href={ERROR_LINKS[error]} className="ml-2 font-bold underline">
                    {error === "login" ? copy.loginLink : copy.limitLink}
                  </Link>
                )}
              </p>
            )}

            {!isLoading && !error && displayedOutput.length === 0 && (
              <div className="flex h-48 flex-col items-center justify-center gap-3 text-center">
                <div className="border-border bg-surface-elevated flex h-14 w-14 items-center justify-center rounded-2xl border">
                  <Brain className="text-foreground-secondary h-7 w-7" />
                </div>
                <p className="text-foreground-secondary text-sm">{t.outputPlaceholder}</p>
              </div>
            )}

            <AnimatePresence>
              {displayedOutput.map((bullet, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4 }}
                  className="text-foreground mb-3 rounded-xl border border-emerald-400/15 bg-emerald-400/5 p-4 text-sm leading-7 whitespace-pre-line"
                >
                  {bullet}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Tips sidebar */}
          <div className="border-border bg-surface-elevated rounded-2xl border p-5 backdrop-blur-sm">
            <div className="mb-4 flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-yellow-400" />
              <span className="text-foreground text-sm font-semibold">{t.writingTips}</span>
            </div>
            <div className="space-y-3">
              {tips.map((tip, i) => (
                <div key={i} className="flex gap-2.5">
                  <ChevronRight className="text-primary mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                  <p className="text-foreground-secondary text-xs leading-5">{tip}</p>
                </div>
              ))}
            </div>
            <div className="border-primary/20 bg-primary/5 mt-6 rounded-xl border p-4">
              <p className="text-primary mb-1 text-xs font-semibold">{t.proTip}</p>
              <p className="text-foreground-secondary text-xs leading-5">{t.proTipText}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
