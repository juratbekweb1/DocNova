"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowUp,
  Bot,
  Check,
  Copy,
  FileText,
  GraduationCap,
  ImagePlus,
  Leaf,
  Library,
  LogIn,
  MessageSquareHeart,
  MessageSquarePlus,
  PenLine,
  RotateCcw,
  Sparkles,
  Square,
  User,
  X,
} from "lucide-react";
import { UpgradeModal } from "@/components/modals/UpgradeModal";
import { useToast } from "@/hooks/use-toast";
import { ChatAnswer } from "@/components/chat/chat-answer";
import { isPicture, readChatImage } from "@/lib/ai/chat-image";
import {
  MAX_CHAT_CONTEXT_IMAGES,
  MAX_CHAT_IMAGES,
  MAX_CHAT_MESSAGE_CHARS,
} from "@/lib/ai/chat-turns";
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
  /** Pictures sent with a question, as data URLs. */
  images?: string[];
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

/** The open conversation survives a page refresh, in this tab only and per user. */
const chatKey = (userId: string) => `docnova:ai-chat:${userId}`;
const DRAFT_KEY = "docnova:ai-chat:draft";

function readStore<T>(key: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

function saveChat(userId: string, messages: ChatMessage[]) {
  const key = chatKey(userId);
  try {
    if (messages.length === 0) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(messages));
  } catch {
    // Too many pictures for the browser's store: keep the words.
    try {
      const words = messages.map((m) => ({
        ...m,
        images: undefined,
        content: m.content || (m.images ? "(rasm)" : ""),
      }));
      sessionStorage.setItem(key, JSON.stringify(words));
    } catch {
      /* storage is off: the chat still works, it just is not kept */
    }
  }
}

/** Earlier pictures go along with every question, so they get only a small share of the upload. */
const MAX_RESENT_IMAGE_CHARS = 600_000;

/** What the model needs to know: finished exchanges, with the newest pictures that fit. */
function toHistory(messages: ChatMessage[], newImages: string[]) {
  let count = newImages.length;
  let chars = 0;
  return messages
    .filter((m, i) => !m.failed && !messages[i + 1]?.failed && (m.content.trim() || m.images))
    .reverse()
    .map(({ role, content, images }) => {
      if (!images) return { role, content };
      count += images.length;
      chars += images.join("").length;
      return count <= MAX_CHAT_CONTEXT_IMAGES && chars <= MAX_RESENT_IMAGE_CHARS
        ? { role, content, images }
        : { role, content: content || "(rasm)" };
    })
    .reverse();
}

const actionClass =
  "text-foreground-secondary hover:bg-surface-elevated hover:text-foreground flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs transition-colors";

const isTouch = () => window.matchMedia("(pointer: coarse)").matches;

export default function AiChatPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const userId = session?.user?.id;
  const { toast } = useToast();
  const holiday = useHoliday();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [upgradeText, setUpgradeText] = useState<string | undefined>();
  const [images, setImages] = useState<string[]>([]);
  const [readingImages, setReadingImages] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
  const restoredFor = useRef<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Follow the answer as it is written, unless the reader has scrolled up.
  useEffect(() => {
    const list = listRef.current;
    if (list && followRef.current && messages.length > 0) list.scrollTop = list.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (!userId || restoredFor.current === userId) return;
    restoredFor.current = userId;
    const saved = readStore<ChatMessage[]>(chatKey(userId));
    const draft = readStore<string>(DRAFT_KEY);
    sessionStorage.removeItem(DRAFT_KEY);
    queueMicrotask(() => {
      if (Array.isArray(saved)) {
        setMessages(
          saved.map((m) =>
            m.role === "assistant" && !m.content
              ? { ...m, content: "Javob kelmay qoldi.", failed: true }
              : m
          )
        );
      }
      if (typeof draft === "string") setInput(draft);
    });
  }, [userId]);

  const messageCount = messages.length;
  useEffect(() => {
    if (userId && messageCount > 0) saveChat(userId, messages);
    // Saved when a question is sent and when its answer ends, not on every streamed word.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, messageCount, isStreaming]);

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

  const goToLogin = (draft: string) => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* storage is off */
    }
    router.push(LOGIN_URL);
  };

  const addFiles = async (files: File[]) => {
    const pictures = files.filter(isPicture);
    if (files.length === 0 || readingImages) return;
    if (status === "unauthenticated") {
      goToLogin(input);
      return;
    }
    const room = MAX_CHAT_IMAGES - images.length;
    let problem = "";
    if (pictures.length < files.length) problem = "Chatga faqat rasm yuborish mumkin (JPG, PNG).";
    if (pictures.length > room) problem = `Bitta savolga ko'pi bilan ${MAX_CHAT_IMAGES} ta rasm.`;

    setReadingImages(true);
    const read = await Promise.allSettled(pictures.slice(0, room).map(readChatImage));
    setReadingImages(false);
    const ready = read.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    if (ready.length < read.length) {
      problem = "Bu rasmni ochib bo'lmadi. JPG yoki PNG rasm tanlang yoki skrinshot yuboring.";
    }
    setImages((prev) => [...prev, ...ready].slice(0, MAX_CHAT_IMAGES));
    if (problem) toast({ title: "Rasm", description: problem, variant: "destructive" });
    if (!isTouch()) inputRef.current?.focus();
  };

  const send = async (text: string, pictures: string[] = images, earlier = messages) => {
    const question = text.trim();
    if ((!question && pictures.length === 0) || isStreaming || readingImages) return;
    if (status === "loading") return; // the page is still finding out who this is
    if (!isSignedIn) {
      goToLogin(question);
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

    const sent = pictures.length > 0 ? { images: pictures } : {};
    const history = toHistory(earlier, pictures);
    const userMessage: ChatMessage = { id: newId(), role: "user", content: question, ...sent };
    followRef.current = true;
    setMessages([...earlier, userMessage, { id: newId(), role: "assistant", content: "" }]);
    setInput("");
    setImages([]);
    setIsStreaming(true);
    const takeBack = () => {
      setMessages(earlier);
      setInput(question);
      setImages(pictures);
    };

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...history, { role: "user", content: question, ...sent }],
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        if (res.status === 401 || data.requireLogin) {
          takeBack();
          goToLogin(question);
          return;
        }
        if (res.status === 403 || data.requireUpgrade) {
          setUpgradeText(data.upgradeMessage);
          setShowUpgrade(true);
          takeBack();
          return;
        }
        throw new Error(
          (res.status === 413 && "Rasmlar hajmi katta. Kamroq rasm yuboring.") ||
            data.error ||
            "Javob olishda xatolik yuz berdi."
        );
      }

      const left = Number(res.headers.get("X-Chat-Remaining") ?? NaN);
      setRemaining(Number.isFinite(left) ? left : null);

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
          err instanceof Error && !(err instanceof TypeError) && err.message
            ? err.message
            : "Aloqa uzildi. Internetni tekshirib, qayta urinib ko'ring.";
        updateLast((m) => ({
          ...m,
          content: m.content ? `${m.content}\n\n_Javob uzilib qoldi._` : message,
          failed: true,
        }));
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
      // On a phone this would open the keyboard over the answer.
      if (!isTouch()) inputRef.current?.focus();
    }
  };

  const stop = () => abortRef.current?.abort();

  const retry = () => {
    const question = messages[messages.length - 2];
    if (question?.role === "user") {
      void send(question.content, question.images ?? [], messages.slice(0, -2));
    }
  };

  const copy = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((id) => (id === msg.id ? null : id)), 1500);
    } catch {
      toast({ title: "Nusxa olinmadi", variant: "destructive" });
    }
  };

  const newChat = () => {
    abortRef.current?.abort();
    if (userId) saveChat(userId, []);
    setMessages([]);
    setInput("");
    setImages([]);
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !isTouch()) {
      e.preventDefault();
      void send(input);
    }
  };

  return (
    <div
      className="relative flex h-[calc(100dvh-64px)] flex-col md:h-[calc(100dvh-80px)]"
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragging(false);
        void addFiles(Array.from(e.dataTransfer.files));
      }}
    >
      {dragging && (
        <div className="bg-background/85 border-gilt! text-foreground pointer-events-none absolute inset-3 z-20 flex flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed text-base font-semibold">
          <ImagePlus className="text-gilt h-9 w-9" />
          Rasmni shu yerga tashlang
        </div>
      )}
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
      <div
        ref={listRef}
        onScroll={(e) => {
          const { scrollHeight, scrollTop, clientHeight } = e.currentTarget;
          followRef.current = scrollHeight - scrollTop - clientHeight < 80;
        }}
        className="flex-1 overflow-y-auto"
      >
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
                uslubga keltiraman. Masala yoki konspekt rasmini ham yuborishingiz mumkin. Suhbat
                davomida oldingi gaplarimizni eslab qolaman.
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
                      {msg.images && (
                        <div className={cn("flex flex-wrap gap-2", msg.content && "mb-2")}>
                          {msg.images.map((src, n) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              key={n}
                              src={src}
                              alt={`Yuborilgan rasm ${n + 1}`}
                              className={cn(
                                "rounded-xl object-contain",
                                msg.images!.length > 1 ? "max-h-40" : "max-h-72"
                              )}
                            />
                          ))}
                        </div>
                      )}
                      {msg.content}
                    </div>
                  ) : (
                    <div
                      className={`min-w-0 flex-1 pt-1 ${msg.failed ? "text-foreground-secondary" : ""}`}
                    >
                      {msg.content ? (
                        <>
                          <ChatAnswer text={msg.content} />
                          {isLastStreaming ? (
                            <span className="bg-gilt ml-0.5 inline-block h-4 w-1.5 animate-pulse align-middle" />
                          ) : (
                            <div className="mt-2 -ml-2 flex gap-1">
                              {!msg.failed && (
                                <button
                                  type="button"
                                  onClick={() => void copy(msg)}
                                  className={actionClass}
                                >
                                  {copiedId === msg.id ? (
                                    <Check className="text-gilt h-3.5 w-3.5" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                  )}
                                  {copiedId === msg.id ? "Nusxa olindi" : "Nusxalash"}
                                </button>
                              )}
                              {i === messages.length - 1 && !isStreaming && (
                                <button type="button" onClick={retry} className={actionClass}>
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  {msg.failed ? "Qayta urinish" : "Boshqacha javob"}
                                </button>
                              )}
                            </div>
                          )}
                        </>
                      ) : (
                        waitingFirstChunk && (
                          <div className="text-foreground-secondary flex items-center gap-3 text-sm">
                            <NovaStar className={cn(styles.thinking, "text-gilt h-5 w-5")} />
                            {messages[i - 1]?.images
                              ? "Rasm yuborilmoqda va o'qilmoqda..."
                              : "Nova o'ylamoqda..."}
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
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
          <div className={cn(styles.box, "p-2")}>
            {(images.length > 0 || readingImages) && (
              <div className="flex flex-wrap items-center gap-3 px-1 pt-1 pb-3">
                {images.map((src, n) => (
                  <div key={n} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Tanlangan rasm ${n + 1}`}
                      className="h-16 w-16 rounded-xl object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, k) => k !== n))}
                      aria-label={`${n + 1}-rasmni olib tashlash`}
                      className="bg-foreground text-background absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {readingImages && (
                  <span className="text-foreground-secondary text-xs">Rasm tayyorlanmoqda...</span>
                )}
              </div>
            )}
            <div className="flex items-end gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  void addFiles(files);
                }}
              />
              <button
                type="button"
                onClick={() => (isSignedIn ? fileRef.current?.click() : goToLogin(input))}
                disabled={readingImages || images.length >= MAX_CHAT_IMAGES || status === "loading"}
                title="Rasm qo'shish"
                aria-label="Rasm qo'shish"
                className="text-gilt hover:bg-surface-elevated flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-40"
              >
                <ImagePlus className="h-5 w-5" />
              </button>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                onPaste={(e) => {
                  const files = Array.from(e.clipboardData.files);
                  // Text copied from Word also carries a picture of itself: keep the text then.
                  if (files.length === 0 || e.clipboardData.getData("text/plain")) return;
                  e.preventDefault();
                  void addFiles(files);
                }}
                rows={1}
                maxLength={MAX_CHAT_MESSAGE_CHARS}
                placeholder={
                  status === "unauthenticated"
                    ? "Savol berish uchun avval tizimga kiring"
                    : images.length > 0
                      ? "Rasm bo'yicha savol..."
                      : "Savol yoki rasm yuboring..."
                }
                aria-label="Savolingiz"
                className="text-foreground placeholder:text-foreground-muted [field-sizing:content] max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-1 py-2 text-base focus:outline-none sm:text-sm"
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
                  disabled={(!input.trim() && images.length === 0) || readingImages}
                  aria-label="Yuborish"
                  className="bg-gilt text-background hover:bg-gilt/90 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-40"
                >
                  <ArrowUp className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
          <p className="text-foreground-muted mt-2 text-center text-[11px]">
            AI xato qilishi mumkin. Muhim ma&apos;lumotlarni manbalar bilan tekshiring.
            {remaining !== null && ` Bu oy yana ${remaining} ta savol qoldi.`}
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
