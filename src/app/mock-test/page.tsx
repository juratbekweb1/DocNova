"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Play,
  ChevronRight,
  Loader2,
  Award,
  CheckCircle,
  Lightbulb,
  Languages,
} from "lucide-react";
import { INTERVIEW_QUESTIONS, MAX_ANSWER_CHARS, readinessLevel } from "@/lib/mock-interview-config";

type InterviewResult = { score: number; grammar: string; content: string; summary: string };

const READINESS = {
  high: { label: "Yuqori", className: "text-emerald-500" },
  medium: { label: "O'rta", className: "text-amber-500" },
  low: { label: "Past", className: "text-red-400" },
};

/** Posts JSON and returns the answer, or throws with the server's own message. */
async function post(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    const message =
      res.status === 401
        ? "Suhbatni boshlash uchun avval hisobingizga kiring."
        : data?.upgradeMessage || data?.error || "Xatolik yuz berdi. Qayta urinib ko'ring.";
    throw new Error(message);
  }
  return data;
}

export default function MockTestPage() {
  const [step, setStep] = useState<"setup" | "test" | "results">("setup");
  const [lang, setLang] = useState("EN");
  const [role, setRole] = useState("Frontend Developer");
  const [difficulty, setDifficulty] = useState("Middle");
  const [questionCount, setQuestionCount] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [token, setToken] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InterviewResult | null>(null);
  const [activeTab, setActiveTab] = useState("overall");

  const run = async (action: () => Promise<void>) => {
    setIsLoading(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Internet aloqasi uzildi. Qayta urinib ko'ring."
          : (err as Error).message
      );
    } finally {
      setIsLoading(false);
    }
  };

  const startTest = () =>
    run(async () => {
      const data = await post("/api/mock-test", { role, difficulty, lang });
      setToken(data.token);
      setCurrentQuestion(data.question);
      setAnswer("");
      setQuestionCount(1);
      setStep("test");
    });

  const submitAnswer = () =>
    run(async () => {
      const data = await post("/api/mock-test/answer", { token, answer });
      if (data.finished) {
        setResult(data.result);
        setActiveTab("overall");
        setStep("results");
        return;
      }
      setToken(data.token);
      setCurrentQuestion(data.question);
      setAnswer("");
      setQuestionCount((c) => c + 1);
    });

  const score = result?.score ?? 0;
  const readiness = READINESS[readinessLevel(score)];
  const errorBox = error && (
    <p
      role="alert"
      className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-400"
    >
      {error}
    </p>
  );

  return (
    <div className="bg-background flex min-h-[calc(100vh-80px)] flex-col items-center px-4 py-12">
      {step === "setup" && (
        <div className="bg-surface border-border w-full max-w-lg rounded-2xl border p-8 shadow-xl">
          <div className="mb-8 text-center">
            <h1 className="text-foreground text-2xl font-bold">AI Mock Interview</h1>
            <p className="text-foreground-secondary mt-2 text-sm">
              Intervyu uchun sozlashingizni tanlang ({INTERVIEW_QUESTIONS} ta savol)
            </p>
          </div>

          <div className="space-y-5">
            <div>
              <label className="text-foreground mb-1.5 block text-sm font-medium">Tili</label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="bg-background border-border focus:border-primary/50 text-foreground w-full rounded-xl border px-4 py-3 text-sm"
              >
                <option value="EN">English</option>
                <option value="RU">Русский</option>
                <option value="TR">Türkçe</option>
                <option value="UZ">O&apos;zbekcha</option>
              </select>
            </div>

            <div>
              <label className="text-foreground mb-1.5 block text-sm font-medium">Lavozim</label>
              <input
                type="text"
                value={role}
                maxLength={80}
                onChange={(e) => setRole(e.target.value)}
                className="bg-background border-border focus:border-primary/50 text-foreground w-full rounded-xl border px-4 py-3 text-sm"
                placeholder="e.g. Frontend Developer"
              />
            </div>

            <div>
              <label className="text-foreground mb-1.5 block text-sm font-medium">Daraja</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="bg-background border-border focus:border-primary/50 text-foreground w-full rounded-xl border px-4 py-3 text-sm"
              >
                <option>Junior</option>
                <option>Middle</option>
                <option>Senior</option>
              </select>
            </div>

            <button
              onClick={startTest}
              disabled={isLoading || role.trim().length < 2}
              className="bg-primary text-primary-foreground hover:bg-primary/90 mt-6 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-bold transition-all disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Play className="h-5 w-5 fill-current" />
              )}
              Boshlash
            </button>
            {errorBox}

            <Link
              href="/academic/mock-test"
              className="border-border hover:border-primary/50 text-foreground-secondary hover:text-foreground flex items-center gap-3 rounded-xl border p-4 text-sm transition-colors"
            >
              <Languages className="text-primary h-5 w-5 shrink-0" />
              <span>
                <strong className="text-foreground block">Til darajangizni bilmoqchimisiz?</strong>
                Ingliz, rus va turk tili testlari (IELTS / CEFR, TRKI, TÖMER)
              </span>
              <ChevronRight className="ml-auto h-4 w-4 shrink-0" />
            </Link>
          </div>
        </div>
      )}

      {step === "test" && (
        <div className="bg-surface border-border w-full max-w-2xl rounded-2xl border p-8 shadow-xl">
          <div className="mb-6 flex items-center justify-between">
            <span className="text-primary bg-primary/10 rounded-full px-3 py-1 text-sm font-bold">
              Savol {questionCount}/{INTERVIEW_QUESTIONS}
            </span>
          </div>
          <h2 className="text-foreground mb-6 text-xl leading-relaxed font-semibold">
            {currentQuestion}
          </h2>

          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={5}
            maxLength={MAX_ANSWER_CHARS}
            disabled={isLoading}
            className="bg-background border-border focus:border-primary/50 text-foreground w-full resize-none rounded-xl border p-4 text-sm"
            placeholder="Javobingizni yozing..."
          />

          {errorBox}
          <div className="mt-6 flex justify-end">
            <button
              onClick={submitAnswer}
              disabled={!answer.trim() || isLoading}
              className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 rounded-xl px-6 py-2.5 font-bold transition-all disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : questionCount >= INTERVIEW_QUESTIONS ? (
                "Yakunlash"
              ) : (
                "Keyingisi"
              )}
              {!isLoading && <ChevronRight className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}

      {step === "results" && result && (
        <div className="bg-surface border-border w-full max-w-3xl rounded-2xl border p-8 text-center shadow-xl">
          <div className="bg-primary/10 relative mb-6 inline-flex h-20 w-20 items-center justify-center rounded-full">
            <svg className="absolute inset-0 h-full w-full -rotate-90 transform">
              <circle
                cx="40"
                cy="40"
                r="36"
                fill="transparent"
                stroke="currentColor"
                strokeWidth="6"
                className="text-border"
              />
              <circle
                cx="40"
                cy="40"
                r="36"
                fill="transparent"
                stroke="currentColor"
                strokeWidth="6"
                strokeDasharray="226"
                strokeDashoffset={226 - (226 * score) / 100}
                className="text-primary"
                strokeLinecap="round"
              />
            </svg>
            <span className="text-primary relative z-10 text-2xl font-bold">{score}%</span>
          </div>
          <h1 className="text-foreground mb-2 text-2xl font-bold">Intervyu Natijasi</h1>

          <div className="bg-background border-border mt-8 overflow-hidden rounded-xl border text-left">
            <div className="border-border bg-surface-elevated flex border-b">
              <button
                onClick={() => setActiveTab("grammar")}
                className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${activeTab === "grammar" ? "bg-primary/10 text-primary border-primary border-b-2" : "text-foreground-secondary hover:text-foreground hover:bg-surface"}`}
              >
                <div className="flex items-center justify-center gap-2">
                  <CheckCircle className="h-4 w-4" /> Grammatika
                </div>
              </button>
              <button
                onClick={() => setActiveTab("content")}
                className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${activeTab === "content" ? "border-b-2 border-amber-500 bg-amber-500/10 text-amber-500" : "text-foreground-secondary hover:text-foreground hover:bg-surface"}`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Lightbulb className="h-4 w-4" /> {"Mazmun & G'oyalar"}
                </div>
              </button>
              <button
                onClick={() => setActiveTab("overall")}
                className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${activeTab === "overall" ? "border-b-2 border-emerald-500 bg-emerald-500/10 text-emerald-500" : "text-foreground-secondary hover:text-foreground hover:bg-surface"}`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Award className="h-4 w-4" /> Umumiy Xulosa
                </div>
              </button>
            </div>

            <div className="p-6">
              {activeTab === "grammar" && (
                <p className="text-foreground-secondary text-sm leading-relaxed whitespace-pre-line">
                  {result.grammar || "Til xatolari bo'yicha izoh berilmadi."}
                </p>
              )}
              {activeTab === "content" && (
                <p className="text-foreground-secondary text-sm leading-relaxed whitespace-pre-line">
                  {result.content}
                </p>
              )}
              {activeTab === "overall" && (
                <p className="text-foreground-secondary text-sm leading-relaxed whitespace-pre-line">
                  Suhbatga tayyorgarlik darajasi:{" "}
                  <span className={`font-bold ${readiness.className}`}>{readiness.label}</span>
                  {"\n\n"}
                  {result.summary}
                </p>
              )}
            </div>
          </div>

          <button
            onClick={() => {
              setStep("setup");
              setResult(null);
              setQuestionCount(0);
            }}
            className="bg-surface-elevated hover:bg-border/50 text-foreground border-border mt-8 rounded-xl border px-6 py-2.5 font-semibold transition-colors"
          >
            Qayta topshirish
          </button>
        </div>
      )}
    </div>
  );
}
