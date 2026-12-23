"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import ReactMarkdown from "react-markdown";
import {
  ArrowUp,
  Bot,
  FileText,
  GraduationCap,
  Leaf,
  Library,
  LogIn,
  MessageSquareHeart,
  MessageSquarePlus,
  PenLine,
  Sparkles,
  Square,
  User,
} from "lucide-react";
import { UpgradeModal } from "@/components/modals/UpgradeModal";
import { useToast } from "@/hooks/use-toast";
import { MAX_CHAT_MESSAGE_CHARS } from "@/lib/ai/chat-turns";
import { NovaStar } from "@/components/holiday/nova-star";
import { StarFir } from "@/components/holiday/star-fir";
import { useHoliday } from "@/components/holiday/use-holiday";
import { openFeedback } from "@/components/modals/feedback-widget";
import { cn } from "@/lib/utils";
import styles from "./ai-chat.module.css";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  failed?: boolean;
}

const LOGIN_URL = `/login?callbackUrl=${encodeURIComponent("/ai-chat")}`;

const SUGGESTIONS = [
  { icon: FileText, text: "Kurs ishim uchun reja tuzib bering: «Raqamli iqtisodiyot»" },
  { icon: Leaf, text: "Fotosintez jarayonini sodda tushuntiring" },
  { icon: PenLine, text: "Referat kirish qismini qanday yozish kerak?" },
  { icon: Library, text: "Adabiyotlar ro'yxatini APA uslubida rasmiylashtirish" },
];

const order = (i: number) => ({ "--i": i }) as React.CSSProperties;

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 11);
}

const markdownClass =
  "text-foreground space-y-3 text-sm leading-relaxed break-words " +
  "[&_a]:text-gilt [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 " +
  "[&_code]:bg-surface-elevated [&_code]:rounded [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[13px] " +
  "[&_h1]:text-base [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-bold [&_h3]:font-semibold " +
  "[&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 " +
  "[&_pre]:bg-surface-elevated [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:p-3 " +
  "[&_strong]:font-semibold [&_table]:w-full [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1 " +
  "[&_th]:border [&_th]:border-border [&_th]:px-2 [&_th]:py-1";

export default function AiChatPage() {
  const router = useRouter();
  const { status } = useSession();
  const { toast } = useToast();
  const holiday = useHoliday();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [upgradeText, setUpgradeText] = useState<string | undefined>();
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (messages.length > 0) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const isSignedIn = status === "authenticated";
  const waitingFirstChunk =
    isStreaming && messages.length > 0 && messages[messages.length - 1].content === "";

  const updateLast = (patch: (msg: ChatMessage) => ChatMessage) =>
    setMessages((prev) => {
      if (prev.length === 0) return prev;
      const next = prev.slice();
      next[next.length - 1] = patch(next[next.length - 1]);
      return next;
    });

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || isStreaming) return;
    if (!isSignedIn) {
      router.push(LOGIN_URL);
      return;
    }
    if (question.length > MAX_CHAT_MESSAGE_CHARS) {
      toast({
        title: "Xabar juda uzun",
        description: `Ko'pi bilan ${MAX_CHAT_MESSAGE_CHARS} belgi yozing.`,
        variant: "destructive",
      });
      return;
    }

    const history = messages
      .filter((m) => !m.failed && m.content.trim())
      .map(({ role, content }) => ({ role, content }));
    const userMessage: ChatMessage = { id: newId(), role: "user", content: question };
    setMessages((prev) => [...prev, userMessage, { id: newId(), role: "assistant", content: "" }]);
    setInput("");
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...history, { role: "user", content: question }] }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        if (res.status === 401 || data.requireLogin) {
          router.push(LOGIN_URL);
          return;
        }
        if (res.status === 403 || data.requireUpgrade) {
          setUpgradeText(data.upgradeMessage);
          setShowUpgrade(true);
          setMessages((prev) => prev.slice(0, -2));
          setInput(question);
          return;
        }
        throw new Error(data.error || "Javob olishda xatolik yuz berdi.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const piece = decoder.decode(value, { stream: true });
        if (piece) updateLast((m) => ({ ...m, content: m.content + piece }));
      }
    } catch (err) {
      if (controller.signal.aborted) {
        updateLast((m) => (m.content ? m : { ...m, content: "_To'xtatildi._", failed: true }));
      } else {
        const message =
          err instanceof Error && err.message ? err.message : "Server bilan aloqa uzildi.";
        updateLast((m) => ({
          ...m,
          content: m.content
            ? `${m.content}\n\n_Javob uzilib qoldi. Qayta so'rab ko'ring._`
            : message,
          failed: true,
        }));
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
      inputRef.current?.focus();
    }
  };

  const stop = () => abortRef.current?.abort();

  const newChat = () => {
    abortRef.current?.abort();
    setMessages([]);
    setInput("");
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(input);
    }
  };

  return (
    <div className="flex h-[calc(100dvh-64px)] flex-col md:h-[calc(100dvh-80px)]">
      {/* Header */}
      <div className={cn(holiday && "pt-7")}>
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="bg-gilt/10 border-gilt/30 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border">
              <Sparkles className="text-gilt h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-foreground text-base font-bold sm:text-lg">AI Chat</h1>
              <p className="text-foreground-secondary truncate text-xs">
                O&apos;qish va akademik yozuv bo&apos;yicha yordamchingiz
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={openFeedback}
              title="Kamchilik yoki taklif bildirish"
              aria-label="Fikr bildirish"
              className="text-foreground-secondary hover:bg-surface-elevated hover:text-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:text-sm"
            >
              <MessageSquareHeart className="text-primary h-4 w-4" />
              <span className="hidden sm:inline">Fikr bildirish</span>
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={newChat}
                className="border-border bg-surface-elevated text-foreground hover:bg-border/50 flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors sm:text-sm"
              >
                <MessageSquarePlus className="text-gilt h-4 w-4" />
                <span className="hidden sm:inline">Yangi suhbat</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center pt-4 text-center sm:pt-8">
              {holiday ? (
                <StarFir className="mb-3 h-36 sm:h-[clamp(8rem,19vh,13rem)]" />
              ) : (
                <div className="bg-gilt/10 border-gilt/30 mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border">
                  <GraduationCap className="text-gilt h-7 w-7" />
                </div>
              )}
              <h2 className={styles.item} style={order(2)}>
                <span
                  className={cn(styles.title, "text-2xl font-extrabold tracking-tight sm:text-4xl")}
                >
                  Bugun nimani o&apos;rganamiz?
                </span>
              </h2>
              <p
                className={cn(
                  styles.item,
                  "text-foreground-secondary mt-3 max-w-lg text-sm sm:text-base"
                )}
                style={order(3)}
              >
                Savol bering, mavzuni tushuntirib beraman, reja tuzaman yoki matningizni ilmiy
                uslubga keltiraman. Suhbat davomida oldingi gaplarimizni eslab qolaman.
              </p>

              {status === "unauthenticated" && (
                <Link
                  href={LOGIN_URL}
                  className="bg-gilt text-background hover:bg-gilt/90 mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors"
                >
                  <LogIn className="h-4 w-4" />
                  Chatdan foydalanish uchun kiring
                </Link>
              )}

              <div className="mt-7 grid w-full max-w-3xl gap-2.5 sm:grid-cols-2 sm:gap-3">
                {SUGGESTIONS.map(({ icon: Icon, text }, i) => (
                  <div key={text} className={cn(styles.item, "grid")} style={order(5 + i)}>
                    <button
                      type="button"
                      onClick={() => void send(text)}
                      disabled={isStreaming || status === "loading"}
                      className={cn(
                        styles.suggestion,
                        "border-border bg-surface hover:border-gilt/50 text-foreground-secondary hover:text-foreground flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm disabled:opacity-50 sm:py-4"
                      )}
                    >
                      <Icon className="text-gilt h-5 w-5 shrink-0" strokeWidth={1.7} />
                      {text}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => {
              const isUser = msg.role === "user";
              const isLastStreaming = isStreaming && i === messages.length - 1;
              return (
                <div key={msg.id} className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                      isUser ? "border-border bg-surface-elevated" : "border-gilt/30 bg-gilt/10"
                    }`}
                  >
                    {isUser ? (
                      <User className="text-foreground-secondary h-4 w-4" />
                    ) : (
                      <Bot className="text-gilt h-4 w-4" />
                    )}
                  </div>
                  {isUser ? (
                    <div className="bg-surface-elevated border-border text-foreground max-w-[85%] rounded-2xl rounded-tr-sm border px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap sm:max-w-[75%]">
                      {msg.content}
                    </div>
                  ) : (
                    <div
                      className={`min-w-0 flex-1 pt-1 ${msg.failed ? "text-foreground-secondary" : ""}`}
                    >
                      {msg.content ? (
                        <div className={markdownClass}>
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                          {isLastStreaming && (
                            <span className="bg-gilt ml-0.5 inline-block h-4 w-1.5 animate-pulse align-middle" />
                          )}
                        </div>
                      ) : (
                        waitingFirstChunk && (
                          <div className="text-foreground-secondary flex items-center gap-3 text-sm">
                            <NovaStar className={cn(styles.thinking, "text-gilt h-5 w-5")} />
                            Nova o&apos;ylamoqda...
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* Input */}
      <div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
          className="mx-auto max-w-4xl px-4 py-3 sm:px-6"
        >
          <div className={cn(styles.box, "flex items-end gap-2 p-2")}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              maxLength={MAX_CHAT_MESSAGE_CHARS}
              placeholder={
                status === "unauthenticated"
                  ? "Savol berish uchun avval tizimga kiring"
                  : "Savolingizni yozing... (Shift+Enter — yangi qator)"
              }
              aria-label="Savolingiz"
              className="text-foreground placeholder:text-foreground-muted [field-sizing:content] max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-sm focus:outline-none"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={stop}
                aria-label="To'xtatish"
                className="border-border bg-surface-elevated text-foreground hover:bg-border/60 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors"
              >
                <Square className="h-4 w-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Yuborish"
                className="bg-gilt text-background hover:bg-gilt/90 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-40"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
            )}
          </div>
          <p className="text-foreground-muted mt-2 text-center text-[11px]">
            AI xato qilishi mumkin. Muhim ma&apos;lumotlarni manbalar bilan tekshiring.
          </p>
        </form>
      </div>

      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        title="AI Chat limiti tugadi"
        description={
          upgradeText ||
          "Bu oy uchun AI Chat limitingiz tugadi. Ko'proq savol berish uchun tarifingizni oshiring."
        }
      />
    </div>
  );
}
