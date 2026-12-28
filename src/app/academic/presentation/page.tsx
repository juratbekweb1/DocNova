"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Presentation,
  Sparkles,
  Download,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  FileText,
  Volume2,
  RotateCcw,
  Palette,
  Layers,
  Lightbulb,
  FileCheck2,
  Plus,
  Trash2,
  Edit3,
  Minus,
  GraduationCap,
  Award,
  CheckSquare,
  Save,
  X,
  Globe2,
  FileImage,
  ImagePlus,
  ImageOff,
} from "lucide-react";
import { StudentSubNav } from "@/components/academic/student-sub-nav";
import { useDocUzScript } from "@/hooks/use-doc-uz-script";
import { applyUzScript } from "@/lib/uzbek-new-alphabet";
import { slideToNewUzbek } from "@/lib/academic/deck/new-alphabet";
import { useToast } from "@/hooks/use-toast";
import type { SlideItem } from "@/lib/academic/deck/types";
import { cardsToText, textToCards } from "@/lib/academic/deck/normalize";
import { layoutSlide } from "@/lib/academic/deck/layout";
import { writeDeck } from "@/lib/academic/deck/render-pptx";
import type { SavedWork } from "@/lib/saved-works";
import { drawSlide } from "@/lib/academic/deck/render-canvas";
import { deckTheme } from "@/lib/academic/deck/theme";
import { DeckSlideCanvas } from "@/components/academic/deck-slide-canvas";
import { UpgradeModal } from "@/components/modals/upgrade-modal";
import { UrlImageModeSync } from "@/components/academic/creation-mode-selector";
import { ImageTopicParser } from "@/components/academic/image-topic-parser";
import { estimateAveragePageCount, formatTopicsAsBlueprint } from "@/lib/academic/topic-parser";
import {
  StaleBuildError,
  deliverPdf,
  describePdfError,
  importWithRetry,
  inAppHint,
  isMobileDevice,
} from "@/lib/pdf-export";
import {
  SLIDE_IMAGE_POSITIONS,
  cropToJpegDataUrl,
  fileToSlideImage,
  loadSlideImage,
  type SlideImagePosition,
} from "@/lib/academic/slide-image-client";
import type { SlideImage } from "@/lib/academic/slide-images";

/**
 * A slide as the user edits it: `autoImage` keeps the photo the site found so
 * "Avtomatik rasm" can bring it back, and `imagePosition` says where the photo
 * sits (right of the text by default).
 */
type DeckSlide = SlideItem & {
  autoImage?: SlideImage;
  imagePosition?: SlideImagePosition;
};

/** Layout of a slide's text + photo row for the given photo position. */
function slidePhotoLayout(position: SlideImagePosition | undefined) {
  const pos = position ?? "right";
  const side = pos === "left" || pos === "right";
  const first = pos === "left" || pos === "top";
  return { pos, side, first };
}

type PresentationStyle = "academic" | "modern" | "minimalist";

interface StyleOption {
  id: PresentationStyle;
  title: string;
  desc: string;
  bgPreview: string;
  cardClass: string;
  canvasBg: string;
  textColor: string;
  accentColor: string;
  badgeClass: string;
  pptxBg: string;
  pptxText: string;
  pptxAccent: string;
}

const STYLE_OPTIONS: StyleOption[] = [
  {
    id: "academic",
    title: "Akademik (Standart)",
    desc: "OTM himoyasi va ilmiy komissiya uchun qat'iy va nufuzli uslub",
    bgPreview: "from-surface to-[#1E3E62]",
    cardClass: "border-amber-500/30 hover:border-amber-500",
    canvasBg: "bg-gradient-to-br from-surface via-[#102A43] to-[#1E3E62]",
    textColor: "text-slate-100",
    accentColor: "text-amber-400",
    badgeClass: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    pptxBg: "0B192C",
    pptxText: "F1F5F9",
    pptxAccent: "F59E0B",
  },
  {
    id: "modern",
    title: "Zamonaviy (Modern)",
    desc: "Konferensiyalar, xalqaro forumlar va startaplar uchun zamonaviy dizayn",
    bgPreview: "from-surface to-[#312E81]",
    cardClass: "border-indigo-500/30 hover:border-indigo-500",
    canvasBg: "bg-gradient-to-br from-surface via-[#1E1B4B] to-[#312E81]",
    textColor: "text-white",
    accentColor: "text-cyan-400",
    badgeClass: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
    pptxBg: "0F172A",
    pptxText: "FFFFFF",
    pptxAccent: "06B6D4",
  },
  {
    id: "minimalist",
    title: "Minimalist (Lakonik)",
    desc: "Monoxrom, qora-oq yuqori kontrast va maksimal aniqlik",
    bgPreview: "from-[#18181B] to-[#27272A]",
    cardClass: "border-slate-600/40 hover:border-slate-400",
    canvasBg: "bg-zinc-950",
    textColor: "text-zinc-100",
    accentColor: "text-emerald-400",
    badgeClass: "bg-zinc-800 text-zinc-300 border-zinc-700",
    pptxBg: "18181B",
    pptxText: "FAFAFA",
    pptxAccent: "10B981",
  },
];

// Bo'limlar ro'yxati (2-rasmdagi barcha bo'limlar)
const ACADEMIC_MODULE_OPTIONS = [
  {
    id: "coursework",
    label: "Kurs ishi",
    icon: GraduationCap,
    defaultSlides: 10,
    desc: "Kurs ishi himoyasi uchun 8-15 ta slayd",
  },
  {
    id: "diplom",
    label: "Diplom (BMI)",
    icon: Award,
    defaultSlides: 15,
    desc: "BMI va magistrlik dissertatsiyasi himoyasi",
  },
  {
    id: "referat",
    label: "Referat & Mustaqil",
    icon: FileText,
    defaultSlides: 8,
    desc: "Mustaqil ta'lim va referatlar taqdimoti",
  },
  {
    id: "exam",
    label: "Imtihon & Test",
    icon: CheckSquare,
    defaultSlides: 12,
    desc: "Bilet savollari va vizual ko'rgazmalar",
  },
  {
    id: "mock",
    label: "Mock Test & Tillar",
    icon: Globe2,
    defaultSlides: 10,
    desc: "IELTS / CEFR taqdimotlari",
  },
];

const SUGGESTED_TOPICS = [
  "Raqamli iqtisodiyot sharoitida bank xizmatlarini transformatsiya qilish",
  "Sun'iy intellekt va mashinali o'rganish texnologiyalarini ta'limga tatbiq etish",
  "O'zbekistonda yashil energetikani rivojlantirishning iqtisodiy samaradorligi",
  "Kiberxavfsizlik tahdidlari va axborot tizimlarini himoyalash mexanizmlari",
  "Zamonaviy korporativ boshqaruvda moliyaviy barqarorlikni ta'minlash",
];

const GENERATION_STEPS = [
  "Tadqiqot mavzusi va ilmiy apparati tahlil qilinmoqda...",
  "Slaydlar ketma-ketligi va reja tuzilmoqda...",
  "Har bir slayd uchun asosiy ilmiy tezislar shakllantirilmoqda...",
  "Ma'ruzachi nutqi (Speaker Notes - nutq matni) yozilmoqda...",
  "PowerPoint (.pptx) va grafik bloklar integratsiyasi tayyorlanmoqda...",
];

function PresentationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  // Wizard state
  const [topic, setTopic] = useState(() => searchParams.get("topic") || "");
  const [sourceText, setSourceText] = useState("");
  const [showSourceText, setShowSourceText] = useState(false);
  const [showImageParser, setShowImageParser] = useState(
    () => searchParams.get("mode") === "image"
  );
  const [slidesCount, setSlidesCount] = useState<number>(() => {
    const raw = Number(searchParams.get("slides"));
    return Number.isFinite(raw) && raw >= 1 && raw <= 100 ? Math.round(raw) : 10;
  });
  const [selectedStyle, setSelectedStyle] = useState<PresentationStyle>("academic");
  const [presentationType, setPresentationType] = useState<string>(
    () => searchParams.get("module") || searchParams.get("type") || "coursework"
  );
  const [language, setLanguage] = useState<"uz" | "uz-cyrl" | "ru" | "en">("uz");
  /** Uzbek Latin spelling of the deck: old (1995) or the 2026 alphabet. */
  const [docUzScript, setDocUzScript] = useDocUzScript();
  const newAlphabet = language === "uz" && docUzScript === "new";
  /** "Tayyorladi" name(s) shown on the cover slide. */
  const [author, setAuthor] = useState("");
  const authorLine = author.trim()
    ? applyUzScript(
        `${language === "ru" ? "ВЫПОЛНИЛ(А)" : language === "en" ? "PREPARED BY" : "TAYYORLADI"}: ${author.trim()}`,
        newAlphabet ? "new" : "old"
      )
    : undefined;

  // Output & viewer state
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [slides, setSlides] = useState<DeckSlide[]>([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(true);
  const [isCopied, setIsCopied] = useState(false);
  const [isExportingPptx, setIsExportingPptx] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [presentationViewMode, setPresentationViewMode] = useState<"single" | "all">("single");
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [upgradeErrorMsg, setUpgradeErrorMsg] = useState("");

  // Slide inline editor state
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editSubtitle, setEditSubtitle] = useState("");
  const [editBulletPoints, setEditBulletPoints] = useState("");
  const [editSpeakerNotes, setEditSpeakerNotes] = useState("");

  const slideRef = useRef<HTMLDivElement>(null);
  const deckExportRef = useRef<HTMLDivElement>(null);
  const imageParserRef = useRef<HTMLDivElement>(null);
  const generateButtonRef = useRef<HTMLButtonElement>(null);
  const deckSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const openImageSection = () => {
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
        openImageSection();
      } else if (customEvent.detail?.mode === null) {
        setShowImageParser(false);
      }
    };
    const handlePopState = () => {
      if (new URLSearchParams(window.location.search).get("mode") === "image") {
        openImageSection();
      }
    };
    window.addEventListener("docnova:url-mode-change", handleUrlModeChange);
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("docnova:url-mode-change", handleUrlModeChange);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  // A deck opened from "Mening ishlarim" (?work=…)
  const savedWorkId = searchParams.get("work");
  useEffect(() => {
    if (!savedWorkId) return;
    let cancelled = false;
    fetch(`/api/works/${encodeURIComponent(savedWorkId)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("not found"))))
      .then(({ work }: { work: SavedWork }) => {
        if (cancelled || !work.deck) return;
        const { slides: saved, style, language: deckLanguage } = work.deck;
        setTopic(work.title);
        setSelectedStyle(style as PresentationStyle);
        setLanguage(deckLanguage as "uz" | "uz-cyrl" | "ru" | "en");
        setSlides((saved as SlideItem[]).map((slide) => ({ ...slide, autoImage: slide.image })));
        setCurrentSlideIndex(0);
        window.setTimeout(() => {
          deckSectionRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
        }, 80);
      })
      .catch(() => {
        if (cancelled) return;
        toast({
          title: "Saqlangan slayd ochilmadi",
          description: "Sahifani yangilab, qayta urinib ko'ring.",
          variant: "destructive",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [savedWorkId, toast]);

  // Animated progress tracker
  useEffect(() => {
    if (!isGenerating) return;
    const interval = setInterval(() => {
      setActiveStepIndex((prev) => (prev < GENERATION_STEPS.length - 1 ? prev + 1 : prev));
    }, 2500);
    return () => clearInterval(interval);
  }, [isGenerating]);

  // Keyboard navigation
  useEffect(() => {
    if (slides.length === 0 || isEditing) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        setCurrentSlideIndex((prev) => (prev < slides.length - 1 ? prev + 1 : prev));
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        setCurrentSlideIndex((prev) => (prev > 0 ? prev - 1 : prev));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [slides.length, isEditing]);

  const activeStyleConfig = STYLE_OPTIONS.find((s) => s.id === selectedStyle) || STYLE_OPTIONS[0];
  const currentSlide = slides[currentSlideIndex];

  // Generate presentation
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      toast({
        title: "Mavzu kiritilmadi",
        description: "Iltimos, taqdimot mavzusini kiriting.",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    setSlides([]);
    setIsEditing(false);

    try {
      const response = await fetch("/api/academic/presentation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(),
          sourceText: sourceText.trim(),
          slidesCount,
          style: selectedStyle,
          language,
          presentationType,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        if (response.status === 401 || data.requireLogin) {
          toast({
            title: "Tizimga kirish zarur 🔒",
            description:
              "Prezentatsiya yaratish uchun profilingizga kiring yoki ro'yxatdan o'ting.",
            variant: "destructive",
          });
          router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
          return;
        }

        if (response.status === 403 || data.requireUpgrade) {
          const quotaMsg =
            data.upgradeMessage ||
            "Prezentatsiya yaratish bo'yicha bepul limitingiz tugadi. Pro yoki Premium tarifga o'ting.";
          setUpgradeErrorMsg(quotaMsg);
          setIsUpgradeModalOpen(true);
          toast({
            title: "AI limitingiz tugadi ⚡",
            description: quotaMsg,
            variant: "destructive",
          });
          return;
        }
        throw new Error(
          data.upgradeMessage || data.error || "Prezentatsiya yaratishda xatolik yuz berdi."
        );
      }

      setSlides(
        (data.slides as SlideItem[]).map((slide) => ({
          ...(newAlphabet ? slideToNewUzbek(slide) : slide),
          autoImage: slide.image,
        }))
      );
      setCurrentSlideIndex(0);
      toast({
        title: "Prezentatsiya tayyor! 🎓",
        description: `${data.slides.length} ta slayd va ma'ruzachi nutqlari muvaffaqiyatli yaratildi.`,
      });
      if (typeof window !== "undefined") {
        window.setTimeout(() => {
          deckSectionRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
        }, 80);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Xatolik yuz berdi";
      toast({
        title: "Xatolik yuz berdi",
        description:
          msg.includes("fetch") || msg.includes("network")
            ? "Tarmoqda uzilish yuz berdi. Internet aloqasini tekshirib, qayta urinib ko'ring."
            : msg,
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Add a new custom slide dynamically
  const handleAddNewSlide = () => {
    const newSlideNum = slides.length + 1;
    const newSlide: SlideItem = {
      slideNumber: newSlideNum,
      type: "content",
      title: `Yangi ilmiy slayd #${newSlideNum}`,
      subtitle: "Amaliy tahlil yoki qo'shimcha ilmiy ma'lumot",
      badge: `0${newSlideNum} / Qo'shimcha`,
      bulletPoints: [
        "Yangi asosiy ilmiy tezis va tahliliy dalil",
        "Amaliyotdagi muammolar va statistik ko'rsatkichlar",
        "Taklif etilayotgan yondashuv va natijalar",
      ],
      cards: [
        {
          heading: "Asosiy tezislar",
          points: [
            "Yangi asosiy ilmiy tezis va tahliliy dalil",
            "Amaliyotdagi muammolar va statistik ko'rsatkichlar",
            "Taklif etilayotgan yondashuv va natijalar",
          ],
        },
      ],
      speakerNotes:
        "Hurmatli komissiya a'zolari! Ushbu qo'shimcha slaydda tadqiqotimizning muhim amaliy natijalarini ko'rib chiqamiz...",
      highlightMetric: `#${newSlideNum}`,
    };

    setSlides((prev) => [...prev, newSlide]);
    setCurrentSlideIndex(slides.length);
    toast({
      title: "Yangi slayd qo'shildi!",
      description: `Slayd ${newSlideNum} muvaffaqiyatli qo'shildi. Matnlarni tahrirlashingiz mumkin.`,
    });
  };

  // Delete current slide
  const handleDeleteCurrentSlide = () => {
    if (slides.length <= 1) {
      toast({
        title: "O'chirib bo'lmaydi",
        description: "Prezentatsiyada kamida 1 ta slayd bo'lishi kerak.",
        variant: "destructive",
      });
      return;
    }

    setSlides((prev) => {
      const filtered = prev.filter((_, idx) => idx !== currentSlideIndex);
      return filtered.map((s, idx) => ({ ...s, slideNumber: idx + 1 }));
    });
    setCurrentSlideIndex((prev) => Math.max(0, prev - 1));
    setIsEditing(false);
    toast({
      title: "Slayd o'chirildi",
    });
  };

  // Slide photo: the user's own picture, its position, or the site's photo back.
  const slideImageInputRef = useRef<HTMLInputElement>(null);

  const updateCurrentSlide = (patch: Partial<DeckSlide>) => {
    setSlides((prev) => prev.map((s, idx) => (idx === currentSlideIndex ? { ...s, ...patch } : s)));
  };

  const handleSlideImageFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const picked = await fileToSlideImage(file);
      updateCurrentSlide({
        image: { ...picked, credit: "", source: "user" },
      });
      toast({
        title: "Rasm qo'yildi",
        description: "Joylashuvini pastdagi tugmalar bilan tanlang.",
      });
    } catch (err) {
      toast({
        title: "Rasmni qo'yib bo'lmadi",
        description: err instanceof Error ? err.message : "Boshqa rasm tanlab ko'ring.",
        variant: "destructive",
      });
    }
  };

  // Start Editing Slide
  const handleStartEdit = () => {
    if (!currentSlide) return;
    setEditTitle(currentSlide.title);
    setEditSubtitle(currentSlide.subtitle || "");
    setEditBulletPoints(
      cardsToText(currentSlide.cards) || currentSlide.bulletPoints.map((p) => `- ${p}`).join("\n")
    );
    setEditSpeakerNotes(currentSlide.speakerNotes || "");
    setIsEditing(true);
  };

  // Save Edited Slide
  const handleSaveEdit = () => {
    if (!currentSlide) return;
    const cards = textToCards(editBulletPoints);
    const points = cards.flatMap((c) => c.points);

    setSlides((prev) =>
      prev.map((s, idx) =>
        idx === currentSlideIndex
          ? {
              ...s,
              title: editTitle.trim() || s.title,
              subtitle: editSubtitle.trim() || undefined,
              bulletPoints: points.length > 0 ? points : s.bulletPoints,
              cards: cards.length > 0 ? cards : s.cards,
              speakerNotes: editSpeakerNotes.trim() || s.speakerNotes,
            }
          : s
      )
    );
    setIsEditing(false);
    toast({
      title: "Slayd yangilandi!",
      description: "O'zgarishlar muvaffaqiyatli saqlandi.",
    });
  };

  // Export genuine PowerPoint (.pptx)
  const handleExportPptx = async () => {
    if (slides.length === 0) return;
    setIsExportingPptx(true);

    try {
      const pptxgen = (await import("pptxgenjs")).default;
      const pres = new pptxgen();

      pres.author = author.trim() || "DocNova";
      pres.title = topic;

      const theme = deckTheme(selectedStyle);
      const authorName = authorLine;
      const sideOf = (s: SlideItem) =>
        (s as DeckSlide).imagePosition === "left" ? ("left" as const) : ("right" as const);
      // Each photo is cropped to the box its slide layout gives it; slides
      // whose layout has no photo skip loading it.
      const photos = await Promise.all(
        slides.map(async (s, index) => {
          const box = layoutSlide(s, {
            index,
            total: slides.length,
            theme,
            author: authorName,
            hasPhoto: true,
            photoSide: sideOf(s),
          }).prims.find((p) => p.kind === "image");
          if (!box) return null;
          const img = await loadSlideImage(s.image?.url);
          return img ? cropToJpegDataUrl(img, box.w, box.h, 1400) : null;
        })
      );
      writeDeck(pres, slides, { theme, author: authorName, photos, photoSide: sideOf });

      const cleanFilename = topic.replace(/[^a-zA-Z0-9_\-]/g, "_").slice(0, 40);
      await pres.writeFile({ fileName: `Prezentatsiya_${cleanFilename}.pptx` });

      toast({
        title: "PowerPoint yuklandi!",
        description: ".pptx fayli ma'ruzachi eslatmalari bilan birga tayyorlandi.",
      });
    } catch (err: unknown) {
      console.error("[PPTX_EXPORT_ERROR]", err);
      toast({
        title: "Eksportda xatolik",
        description: "PowerPoint faylini yuklab olishda muammo yuz berdi.",
        variant: "destructive",
      });
    } finally {
      setIsExportingPptx(false);
    }
  };

  const triggerPrintFallback = () => {
    setPresentationViewMode("all");

    const styleId = "dynamic-presentation-print-style";
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    styleEl.innerHTML = `
      @media print {
        @page {
          size: A4 landscape;
          margin: 0;
        }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background-color: #0B192C !important;
          color: #FFFFFF !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body * {
          visibility: hidden;
        }
        .presentation-pdf-deck,
        .presentation-pdf-deck * {
          visibility: visible !important;
        }
        .presentation-pdf-deck {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        .presentation-pdf-slide {
          width: 297mm !important;
          height: 210mm !important;
          max-height: 210mm !important;
          margin: 0 !important;
          padding: 16mm 20mm !important;
          border: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          page-break-after: always !important;
          break-after: page !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
          box-sizing: border-box !important;
          display: flex !important;
          flex-direction: column !important;
          justify-content: space-between !important;
          overflow: hidden !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .presentation-pdf-slide:last-child {
          page-break-after: auto !important;
          break-after: auto !important;
        }
        nav, header, footer, button, form, .print-hidden {
          display: none !important;
        }
      }
    `;

    setTimeout(() => {
      window.print();
    }, 350);
  };

  // Export genuine Presentation PDF with mobile fallback & dynamic print stylesheet
  const handleExportPdf = async () => {
    if (slides.length === 0) return;
    setIsExportingPdf(true);

    const isMobile = isMobileDevice();

    const cleanFilename =
      topic
        .replace(/[^a-zA-Z0-9\u0400-\u04FF_\-]/g, "_")
        .replace(/_+/g, "_")
        .slice(0, 40) || "Prezentatsiya";

    try {
      // Canvas 2D + pdf-lib renderer: no DOM capture (immune to Tailwind v4 oklch colors
      // and html2canvas memory crashes), works identically on mobile & desktop.
      const { PDFDocument } = await importWithRetry(() => import("pdf-lib"));
      const pdfDoc = await PDFDocument.create();

      const W = isMobile ? 1280 : 1600;
      const H = isMobile ? 720 : 900;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D konteksti yaratilmadi");

      const theme = deckTheme(selectedStyle);
      const authorName = authorLine;
      const pdfPhotos = await Promise.all(slides.map((s) => loadSlideImage(s.image?.url)));

      for (const [slideIdx, s] of slides.entries()) {
        const photo = pdfPhotos[slideIdx];
        drawSlide(ctx, s, {
          index: slideIdx,
          total: slides.length,
          theme,
          author: authorName,
          photo,
          photoSize: photo ? { width: photo.naturalWidth, height: photo.naturalHeight } : undefined,
          photoSide: s.imagePosition === "left" ? "left" : "right",
        });

        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        const base64Data = dataUrl.split(",")[1];
        const binaryStr = window.atob(base64Data);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }

        const jpgImage = await pdfDoc.embedJpg(bytes);
        const pageWidth = 841.89; // 16:9 widescreen (same width as A4 landscape)
        const pageHeight = 473.56;
        const page = pdfDoc.addPage([pageWidth, pageHeight]);
        page.drawImage(jpgImage, {
          x: 0,
          y: 0,
          width: pageWidth,
          height: pageHeight,
        });
        // Yield to the UI thread between slides (prevents mobile watchdog kills)
        await new Promise((r) => setTimeout(r, 0));
      }

      canvas.width = 0;
      canvas.height = 0;

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });

      const result = await deliverPdf(blob, `Prezentatsiya_${cleanFilename}.pdf`);
      if (result !== "cancelled") {
        toast({
          title: "PDF muvaffaqiyatli tayyorlandi! 📄",
          description:
            inAppHint() ?? `Barcha ${slides.length} ta slayd PDF formatida yuklab olindi.`,
        });
      }
    } catch (err: unknown) {
      console.error("[PDF_EXPORT_ERROR]", err);
      if (err instanceof StaleBuildError) {
        toast({ title: "Sahifani yangilang 🔄", description: err.message, variant: "destructive" });
        return;
      }
      toast({
        title: "PDF chop etish oynasi ochildi 🖨️",
        description: describePdfError(err),
      });
      triggerPrintFallback();
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Copy All Slides to Clipboard
  const handleCopyAll = async () => {
    if (slides.length === 0) return;
    const text = slides
      .map((s, i) => {
        // Everything the slide shows: cards, steps, table and callout, not only the short bullets.
        const body =
          [
            s.steps?.length ? cardsToText(s.steps) : "",
            cardsToText(s.cards) || s.bulletPoints.map((b) => `- ${b}`).join("\n"),
            s.table ? [s.table.headers, ...s.table.rows].map((r) => r.join(" | ")).join("\n") : "",
            s.chart ? `Diagramma: ${s.chart.title}` : "",
            s.stats?.map((st) => `${st.value} — ${st.label}`).join("\n") ?? "",
            s.timeline
              ?.map((t) => `${t.when}: ${t.title}${t.text ? ` — ${t.text}` : ""}`)
              .join("\n") ?? "",
            s.compare ? cardsToText([s.compare.left, s.compare.right]) : "",
            s.pyramid ? cardsToText(s.pyramid) : "",
            s.callout?.text
              ? `${s.callout.title ? `${s.callout.title}: ` : ""}${s.callout.text}`
              : "",
          ]
            .filter(Boolean)
            .join("\n\n") || "-";
        return (
          `=== SLAYD ${i + 1}: ${s.title.toUpperCase()} ===\n` +
          (s.subtitle ? `${s.subtitle}\n` : "") +
          `\n${body}\n\n` +
          `🎤 Ma'ruzachi nutqi (Speaker Notes):\n${s.speakerNotes}\n`
        );
      })
      .join("\n" + "-".repeat(40) + "\n\n");

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      toast({
        title: "Nusxalab bo'lmadi",
        description:
          "Brauzer buferga yozishga ruxsat bermadi. Sahifani bosib, qayta urinib ko'ring.",
        variant: "destructive",
      });
      return;
    }
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
    toast({
      title: "Nusxalandi!",
      description: "Barcha slaydlar va ma'ruzachi nutqlari buferga olindi.",
    });
  };

  // Browser Fullscreen presentation mode
  const handleToggleFullscreen = () => {
    if (!slideRef.current) return;
    if (!document.fullscreenElement) {
      slideRef.current.requestFullscreen().catch((err) => {
        console.error(err);
      });
    } else {
      document.exitFullscreen().catch((err) => {
        console.error(err);
      });
    }
  };

  return (
    <div className="bg-background text-foreground min-h-screen pb-20">
      {/* Sub Nav */}
      <StudentSubNav activeTab="presentation" />

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="bg-primary/10 border-primary/20 text-primary mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold">
            <Presentation className="h-4 w-4" />
            <span>PowerPoint (.pptx) & AI Generator</span>
          </div>
          <h1 className="text-foreground flex items-center gap-3 text-2xl font-bold tracking-tight sm:text-3xl">
            Prezentatsiya va Slaydlar Yaratuvchi
            <span className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
              Istalgancha slayd
            </span>
          </h1>
          <p className="text-foreground-secondary mt-2 max-w-3xl text-sm sm:text-base">
            Kurs ishi, diplom (BMI), referat yoki imtihonlar uchun o&apos;zingiz xohlagancha slayd
            qo&apos;shing, har bir slayd uchun ilmiy tezislar va ma&apos;ruzachi nutqini (Speaker
            Notes) 1-bosishda tayyorlang.
          </p>
        </div>

        {/* Studio Grid: Left Form & Right Deck */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT: Parameters Form */}
          <div
            className={`${slides.length > 0 ? "lg:col-span-4" : "lg:col-span-7"} transition-all duration-300`}
          >
            <div className="border-border bg-surface-card space-y-5 rounded-2xl border p-5 shadow-sm sm:p-6">
              <UrlImageModeSync />
              <div className="flex flex-col gap-3 rounded-xl border border-sky-500/30 bg-sky-500/5 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <p className="text-foreground text-xs font-bold sm:text-sm">
                    Mavzular rasm ko&apos;rinishida bormi?
                  </p>
                  <p className="text-foreground-muted text-[11px] leading-relaxed">
                    Telefon galereyasidan rasm tashlang — AI mavzularni ajratadi va har biri uchun
                    nechta slayd/bet tayyorlashni belgilaysiz.
                  </p>
                </div>
                <label
                  htmlFor="presentation-image-upload-input"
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
                        "presentation-image-upload-input"
                      ) as HTMLInputElement | null;
                      inputEl?.click();
                    }
                  }}
                  className="inline-flex min-h-[42px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-sky-600 sm:w-auto"
                >
                  <FileImage className="h-4 w-4 shrink-0" />
                  <span>Rasm tashlash</span>
                </label>
              </div>

              <div
                ref={imageParserRef}
                className={showImageParser ? "block" : "sr-only"}
                aria-hidden={!showImageParser}
              >
                <ImageTopicParser
                  workType="presentation"
                  accentColor="blue"
                  fileInputId="presentation-image-upload-input"
                  defaultPagesPerTopic="10"
                  subjectHint={topic}
                  onImageSelected={() => setShowImageParser(true)}
                  onApplyTopicsToForm={(topics) => {
                    if (topics.length === 0) return;
                    const primaryTopic = topics[0]?.title?.trim();
                    if (primaryTopic) {
                      setTopic(primaryTopic);
                    }
                    setSourceText(formatTopicsAsBlueprint(topics));
                    setShowSourceText(true);
                    const numericSlides = Math.round(
                      topics.reduce(
                        (sum, item) => sum + estimateAveragePageCount(item.pageCount || "10"),
                        0
                      )
                    );
                    if (numericSlides > 0) {
                      setSlidesCount(Math.min(100, Math.max(1, numericSlides)));
                    }
                    toast({
                      title: "Rasmdan prezentatsiya mavzulari qo'llandi!",
                      description: `${topics.length} ta mavzu va slaydlar hajmi shaklga joylashtirildi.`,
                    });
                    if (typeof window !== "undefined") {
                      window.setTimeout(() => {
                        generateButtonRef.current?.scrollIntoView?.({
                          behavior: "smooth",
                          block: "nearest",
                        });
                      }, 80);
                    }
                  }}
                  onWorksGenerated={(works) => {
                    if (works.length === 0) return;
                    const combinedMarkdown = works
                      .map((w, idx) => `# ${idx + 1}. ${w.title}\n\n${w.content}`)
                      .join("\n\n---\n\n");
                    const primaryTopic = works[0]?.title?.trim();
                    if (primaryTopic) {
                      setTopic(primaryTopic);
                    }
                    setSourceText(combinedMarkdown);
                    setShowSourceText(true);
                    const totalSlides = Math.round(
                      works.reduce(
                        (sum, item) => sum + estimateAveragePageCount(item.pageCount || "10"),
                        0
                      )
                    );
                    if (totalSlides > 0) {
                      setSlidesCount(Math.min(100, Math.max(1, totalSlides)));
                    }
                    toast({
                      title: "Rasmdan taqdimot materiallari tayyorlandi!",
                      description: `${works.length} ta mavzu shaklga joylashtirildi. Slaydlar yaratish tugmasini bosing.`,
                    });
                    if (typeof window !== "undefined") {
                      window.setTimeout(() => {
                        generateButtonRef.current?.scrollIntoView?.({
                          behavior: "smooth",
                          block: "nearest",
                        });
                      }, 80);
                    }
                  }}
                  compact
                />
              </div>

              <form onSubmit={handleGenerate} className="space-y-5">
                {/* 2-RASMDAGI BARCHA BO'LIMLAR TANLOVI */}
                <div>
                  <p className="text-foreground-secondary block text-xs font-semibold">
                    Slaydlar qaysi ishning himoyasi uchun?
                  </p>
                  <p className="text-foreground-muted mt-0.5 mb-2 text-[11px] leading-snug">
                    Masalan, kurs ishingizni himoya qilsangiz — &quot;Kurs ishi&quot;. Bu slaydlar
                    soni va tuzilishini moslaydi.
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {ACADEMIC_MODULE_OPTIONS.map((mod) => (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => {
                          setPresentationType(mod.id);
                          setSlidesCount(mod.defaultSlides);
                        }}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold transition-all ${
                          presentationType === mod.id
                            ? "border-primary bg-primary/10 text-primary ring-primary shadow-sm ring-1"
                            : "border-border bg-background text-foreground-secondary hover:bg-surface-elevated"
                        }`}
                      >
                        <mod.icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{mod.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Topic Input */}
                <div>
                  <label className="text-foreground-secondary mb-1 block text-xs font-semibold">
                    Prezentatsiya mavzusi *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Masalan: Raqamli iqtisodiyot sharoitida bank xizmatlarini transformatsiya qilish..."
                    className="border-border bg-background text-foreground focus:border-primary w-full rounded-xl border px-3.5 py-2.5 text-xs leading-snug focus:outline-none sm:text-sm"
                  />

                  {/* Topic Suggestions Chips */}
                  <div className="mt-2">
                    <span className="text-foreground-muted mb-1.5 flex items-center gap-1 text-[11px] font-semibold">
                      <Lightbulb className="h-3 w-3 text-amber-400" />
                      <span>Tavsiya etilgan mavzular:</span>
                    </span>
                    <div className="space-y-1">
                      {SUGGESTED_TOPICS.slice(0, 3).map((item, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setTopic(item)}
                          className="border-border/70 bg-surface-elevated/70 hover:bg-primary/10 hover:border-primary/40 text-foreground-secondary hover:text-foreground block w-full cursor-pointer truncate rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-all"
                        >
                          → {item}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* SLAYDLAR SONI: FOYDALANUVCHI O'ZI XOHLAGANCHA QO'SHADI */}
                <div className="border-primary/20 bg-primary/5 space-y-3 rounded-xl border p-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-foreground block text-xs font-bold">
                        Slaydlar soni
                      </label>
                      <span className="text-foreground-muted text-[11px]">
                        Istalgancha slayd belgilashingiz mumkin (1 dan 100 tagacha)
                      </span>
                    </div>
                    <span className="text-primary bg-primary/10 border-primary/30 rounded-lg border px-3 py-1 text-sm font-extrabold">
                      {slidesCount} ta slayd
                    </span>
                  </div>

                  {/* Stepper & Direct Custom Number Input */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSlidesCount((prev) => Math.max(1, prev - 1))}
                      className="border-border bg-background hover:bg-surface-elevated text-foreground flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border text-sm font-bold transition-all"
                      title="1 ta kamaytirish"
                    >
                      <Minus className="h-4 w-4" />
                    </button>

                    <div className="relative flex-1">
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={slidesCount}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val)) {
                            setSlidesCount(Math.min(100, Math.max(1, val)));
                          }
                        }}
                        className="border-border bg-background text-foreground focus:border-primary h-9 w-full rounded-lg border px-3 text-center text-sm font-bold focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setSlidesCount((prev) => Math.min(100, prev + 1))}
                      className="border-border bg-background hover:bg-surface-elevated text-foreground flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border text-sm font-bold transition-all"
                      title="1 ta qo'shish"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Quick Preset Pills */}
                  <div>
                    <span className="text-foreground-muted mb-1.5 block text-[10px] font-bold tracking-wider uppercase">
                      Tezkor parametrlar:
                    </span>
                    <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                      {[5, 10, 15, 20, 25, 30, 50, 100].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setSlidesCount(cnt)}
                          className={`cursor-pointer rounded-lg border py-1.5 text-xs font-semibold transition-all ${
                            slidesCount === cnt
                              ? "bg-primary border-primary text-white shadow-sm"
                              : "bg-background border-border text-foreground hover:bg-surface-elevated"
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Optional Raw Coursework Text Accordion */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowSourceText(!showSourceText)}
                    className="text-primary flex cursor-pointer items-center gap-1.5 text-xs font-semibold hover:underline"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>
                      {showSourceText
                        ? "Kurs ishi yoki diplom matnini yashirish"
                        : "+ Kurs ishi, diplom yoki referat matnini kiritish (ixtiyoriy)"}
                    </span>
                  </button>

                  {showSourceText && (
                    <div className="mt-2">
                      <textarea
                        rows={4}
                        value={sourceText}
                        onChange={(e) => setSourceText(e.target.value)}
                        placeholder="Kurs ishingiz yoki referatingizdan parcha nusxalang. AI slaydlar va ma'ruzachi nutqini ushbu matnga to'liq asoslab beradi..."
                        className="border-border bg-background text-foreground focus:border-primary w-full rounded-xl border px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {/* Design Style Selector */}
                <div>
                  <label className="text-foreground-secondary mb-2 block flex items-center gap-1.5 text-xs font-semibold">
                    <Palette className="text-primary h-3.5 w-3.5" />
                    <span>Dizayn va Ranglar uslubi</span>
                  </label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {STYLE_OPTIONS.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setSelectedStyle(style.id)}
                        className={`relative cursor-pointer rounded-xl border p-3 text-left transition-all ${
                          selectedStyle === style.id
                            ? "border-primary bg-primary/10 ring-primary shadow-sm ring-1"
                            : "border-border bg-background hover:bg-surface-elevated"
                        }`}
                      >
                        <div
                          className={`h-2 w-full rounded-full bg-gradient-to-r ${style.bgPreview} mb-2`}
                        />
                        <div className="text-foreground text-xs font-bold">{style.title}</div>
                        <div className="text-foreground-muted mt-0.5 line-clamp-2 text-[10px] leading-snug">
                          {style.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Author shown on the cover slide */}
                <div>
                  <label
                    htmlFor="presentation-author"
                    className="text-foreground-secondary mb-1 block text-xs font-semibold"
                  >
                    Tayyorladi (ixtiyoriy)
                  </label>
                  <input
                    id="presentation-author"
                    type="text"
                    maxLength={90}
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Masalan: Aliyeva Madina va Karimov Jasur"
                    className="border-border bg-background text-foreground focus:border-primary w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none sm:text-sm"
                  />
                  <p className="text-foreground-muted mt-1 text-[11px]">
                    Ism-familiyangiz birinchi (titul) slaydda chiqadi.
                  </p>
                </div>

                {/* Language Selection */}
                <div>
                  <label className="text-foreground-secondary mb-1 block text-xs font-semibold">
                    Yozish tili
                  </label>
                  <div className="grid grid-cols-2 gap-1" data-uz-keep>
                    {[
                      {
                        key: "uz",
                        id: "uz" as const,
                        script: "old" as const,
                        label: "O'zbek",
                        flag: "🇺🇿",
                      },
                      {
                        key: "uz-new",
                        id: "uz" as const,
                        script: "new" as const,
                        label: "Özbek (yangi imlo)",
                        flag: "🇺🇿",
                      },
                      {
                        key: "ru",
                        id: "ru" as const,
                        script: "old" as const,
                        label: "Русский",
                        flag: "🇷🇺",
                      },
                      {
                        key: "en",
                        id: "en" as const,
                        script: "old" as const,
                        label: "English",
                        flag: "🇬🇧",
                      },
                    ].map((lang) => (
                      <button
                        key={lang.key}
                        type="button"
                        onClick={() => {
                          setLanguage(lang.id);
                          setDocUzScript(lang.script);
                        }}
                        className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg border py-2 text-xs font-semibold transition-all ${
                          language === lang.id && (lang.id !== "uz" || docUzScript === lang.script)
                            ? "bg-primary border-primary text-white"
                            : "bg-background border-border text-foreground hover:bg-surface-elevated"
                        }`}
                      >
                        <span className="text-xs">{lang.flag}</span>
                        <span className="truncate">{lang.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Submit Action */}
                <button
                  ref={generateButtonRef}
                  type="submit"
                  disabled={isGenerating}
                  className="bg-primary hover:bg-primary-hover flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-md transition-all disabled:opacity-50 sm:text-sm"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {isGenerating
                      ? "Slaydlar yaratilmoqda..."
                      : `Prezentatsiyani Generatsiya Qilish (${slidesCount} ta slayd)`}
                  </span>
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT: Slide Deck Preview & Actions */}
          <div
            ref={deckSectionRef}
            className={`${slides.length > 0 ? "lg:col-span-8" : "lg:col-span-5"} transition-all duration-300`}
          >
            {isGenerating && (
              <div className="border-border bg-surface-card space-y-6 rounded-2xl border p-8 text-center">
                <div className="bg-primary/10 border-primary/20 text-primary inline-flex animate-pulse rounded-2xl border p-4">
                  <Presentation className="h-10 w-10 animate-bounce" />
                </div>
                <div>
                  <h3 className="text-foreground text-lg font-bold">
                    Prezentatsiya va Ma&apos;ruzachi nutqi yaratilmoqda...
                  </h3>
                  <p className="text-foreground-secondary mt-1 text-xs">
                    Google Gemini AI {slidesCount} ta slayd va har bir slayd uchun nutq matnini
                    tayyorlamoqda
                  </p>
                </div>

                {/* Generation Steps */}
                <div className="mx-auto max-w-md space-y-2 text-left">
                  {GENERATION_STEPS.map((step, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center gap-3 rounded-lg border p-2 text-xs transition-all ${
                        idx === activeStepIndex
                          ? "bg-primary/10 border-primary text-primary font-bold shadow-sm"
                          : idx < activeStepIndex
                            ? "border-emerald-500/30 bg-emerald-500/10 font-medium text-emerald-400"
                            : "bg-surface-elevated/40 border-border/40 text-foreground-muted"
                      }`}
                    >
                      {idx < activeStepIndex ? (
                        <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <div
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            idx === activeStepIndex ? "bg-primary animate-ping" : "bg-border"
                          }`}
                        />
                      )}
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!isGenerating && slides.length === 0 && (
              <div className="border-border/80 bg-surface-card/40 space-y-4 rounded-2xl border border-dashed p-10 text-center">
                <div className="bg-surface-elevated text-foreground-muted mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
                  <Layers className="h-7 w-7" />
                </div>
                <h3 className="text-foreground text-base font-bold">
                  Prezentatsiya maydoni bo&apos;sh
                </h3>
                <p className="text-foreground-secondary mx-auto max-w-sm text-xs leading-relaxed">
                  Chap tomondagi maydonga mavzuni kiriting va o&apos;zingiz xohlagancha slayd sonini
                  belgilang (masalan: 8, 10, 15 yoki 30 ta). AI sizga PowerPoint (.pptx) formati va
                  ma&apos;ruzachi nutqini tayyorlab beradi.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <span className="bg-surface-elevated border-border text-foreground-secondary rounded-full border px-2.5 py-1 text-[11px]">
                    PowerPoint (.pptx)
                  </span>
                  <span className="bg-surface-elevated border-border text-foreground-secondary rounded-full border px-2.5 py-1 text-[11px]">
                    Speaker Notes (Nutq)
                  </span>
                  <span className="bg-surface-elevated border-border text-foreground-secondary rounded-full border px-2.5 py-1 text-[11px]">
                    Istalgancha slayd qo&apos;shish
                  </span>
                </div>
              </div>
            )}

            {!isGenerating && slides.length > 0 && currentSlide && (
              <div className="space-y-4">
                {/* Actions Toolbar */}
                <div className="border-border bg-surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3 shadow-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-foreground text-xs font-semibold">
                      Slayd {currentSlideIndex + 1} / {slides.length}
                    </span>
                    <span className="text-foreground-muted text-xs">
                      • {activeStyleConfig.title}
                    </span>

                    {/* View Mode Toggle */}
                    <div className="border-border bg-surface-elevated/80 flex items-center rounded-lg border p-0.5">
                      <button
                        type="button"
                        onClick={() => setPresentationViewMode("single")}
                        className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                          presentationViewMode === "single"
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-foreground-secondary hover:text-foreground"
                        }`}
                      >
                        Bitta slayd
                      </button>
                      <button
                        type="button"
                        onClick={() => setPresentationViewMode("all")}
                        className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                          presentationViewMode === "all"
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-foreground-secondary hover:text-foreground"
                        }`}
                      >
                        Barcha slaydlar ({slides.length})
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Add Slide Button */}
                    <button
                      type="button"
                      onClick={handleAddNewSlide}
                      className="bg-primary/10 hover:bg-primary/20 text-primary border-primary/30 flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-all"
                      title="Yangi slayd qo'shish"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>+ Slayd qo&apos;shish</span>
                    </button>

                    {/* Edit Slide Button */}
                    <button
                      type="button"
                      onClick={() => (isEditing ? setIsEditing(false) : handleStartEdit())}
                      className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                        isEditing
                          ? "border-amber-500/40 bg-amber-500/20 text-amber-300"
                          : "bg-surface-elevated border-border text-foreground-secondary"
                      }`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>{isEditing ? "Yopish" : "Tahrirlash"}</span>
                    </button>

                    {/* Delete Slide Button */}
                    {slides.length > 1 && (
                      <button
                        type="button"
                        onClick={handleDeleteCurrentSlide}
                        className="flex cursor-pointer items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-xs font-semibold text-red-400 transition-all hover:bg-red-500/20"
                        title="Ushbu slaydni o'chirish"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {/* Speaker Notes Toggle */}
                    <button
                      type="button"
                      onClick={() => setShowSpeakerNotes(!showSpeakerNotes)}
                      className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                        showSpeakerNotes
                          ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                          : "bg-surface-elevated border-border text-foreground-secondary"
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Nutq matni</span>
                    </button>

                    {/* Copy All */}
                    <button
                      type="button"
                      onClick={handleCopyAll}
                      className="border-border bg-surface-elevated hover:bg-surface-elevated/80 text-foreground flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{isCopied ? "Nusxalandi" : "Nusxa"}</span>
                    </button>

                    {/* Fullscreen Preview */}
                    <button
                      type="button"
                      onClick={handleToggleFullscreen}
                      className="border-border bg-surface-elevated hover:bg-surface-elevated/80 text-foreground flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                      title="To'liq ekranda ko'rish"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>

                    {/* Export PDF */}
                    <button
                      type="button"
                      onClick={handleExportPdf}
                      disabled={isExportingPdf}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-red-500 disabled:opacity-50"
                      title="Barcha slaydlarni PDF formatida yuklab olish"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>{isExportingPdf ? "PDF..." : "PDF (.pdf)"}</span>
                    </button>

                    {/* Export PowerPoint (.pptx) */}
                    <button
                      type="button"
                      onClick={handleExportPptx}
                      disabled={isExportingPptx}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-emerald-500 disabled:opacity-50"
                      title="PowerPoint faylini yuklab olish"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{isExportingPptx ? "Eksport..." : "PowerPoint (.pptx)"}</span>
                    </button>
                  </div>
                </div>

                {/* INLINE SLIDE EDITOR (When Edit Mode is Active) */}
                {isEditing && (
                  <div className="border-primary/30 bg-surface-card space-y-3 rounded-2xl border p-4 shadow-lg">
                    <div className="border-border flex items-center justify-between border-b pb-2">
                      <span className="text-primary flex items-center gap-1.5 text-xs font-bold">
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Slayd #{currentSlide.slideNumber} matnini tahrirlash</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsEditing(false)}
                          className="border-border hover:bg-surface-elevated text-foreground-secondary flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-xs"
                        >
                          <X className="h-3 w-3" />
                          <span>Bekor qilish</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveEdit}
                          className="bg-primary hover:bg-primary-hover flex cursor-pointer items-center gap-1 rounded-md px-3 py-1 text-xs font-bold text-white"
                        >
                          <Save className="h-3 w-3" />
                          <span>Saqlash</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-foreground-secondary mb-1 block text-[11px] font-semibold">
                          Slayd sarlavhasi
                        </label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="border-border bg-background text-foreground focus:border-primary w-full rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-foreground-secondary mb-1 block text-[11px] font-semibold">
                          Kichik sarlavha (subtitle)
                        </label>
                        <input
                          type="text"
                          value={editSubtitle}
                          onChange={(e) => setEditSubtitle(e.target.value)}
                          className="border-border bg-background text-foreground focus:border-primary w-full rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-foreground-secondary mb-1 block text-[11px] font-semibold">
                        Kartochkalar: birinchi qator — sarlavha, &quot;- &quot; bilan boshlangan
                        qatorlar — tezislar; kartochkalar orasida bo&apos;sh qator
                      </label>
                      <textarea
                        rows={8}
                        value={editBulletPoints}
                        onChange={(e) => setEditBulletPoints(e.target.value)}
                        className="border-border bg-background text-foreground focus:border-primary w-full rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-foreground-secondary mb-1 block text-[11px] font-semibold">
                        Ma&apos;ruzachi nutqi (Speaker Notes)
                      </label>
                      <textarea
                        rows={2}
                        value={editSpeakerNotes}
                        onChange={(e) => setEditSpeakerNotes(e.target.value)}
                        className="border-border bg-background text-foreground focus:border-primary w-full rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* VIEW MODE: ALL SLIDES (Always mounted in DOM for reliable PDF/Print capture) */}
                <div
                  ref={deckExportRef}
                  className={`presentation-pdf-deck space-y-6 ${
                    presentationViewMode === "all" ? "block" : "hidden print:block"
                  }`}
                >
                  {slides.map((s, idx) => (
                    <div
                      key={idx}
                      className="presentation-pdf-slide space-y-2"
                      style={{ pageBreakAfter: "always", breakAfter: "page" }}
                    >
                      <DeckSlideCanvas
                        slide={s}
                        index={idx}
                        total={slides.length}
                        style={selectedStyle}
                        author={authorLine}
                        imagePosition={s.imagePosition}
                        className="border-border/80 rounded-2xl border shadow-xl"
                      />
                      {showSpeakerNotes && s.speakerNotes && (
                        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-200/90 italic">
                          <span className="font-bold text-amber-300 not-italic">
                            🎤 Nutq matni:{" "}
                          </span>
                          &quot;{s.speakerNotes}&quot;
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {presentationViewMode === "single" && (
                  <>
                    {/* ACTIVE SLIDE CANVAS (16:9 Aspect Ratio on desktop, adaptive on mobile) */}
                    <div
                      ref={slideRef}
                      className="relative flex w-full items-center justify-center overflow-hidden rounded-2xl bg-black shadow-2xl"
                    >
                      <DeckSlideCanvas
                        slide={currentSlide}
                        index={currentSlideIndex}
                        total={slides.length}
                        style={selectedStyle}
                        author={authorLine}
                        imagePosition={currentSlide.imagePosition}
                        className="border-border/80 rounded-2xl border"
                      />
                    </div>

                    {/* Slide photo panel: own picture, position, site photo back, no photo */}
                    <div className="border-border bg-surface-card flex flex-wrap items-center gap-2 rounded-2xl border p-3">
                      <span className="text-foreground-secondary mr-1 text-xs font-bold">
                        Slayd rasmi:
                      </span>
                      <input
                        ref={slideImageInputRef}
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        tabIndex={-1}
                        aria-hidden="true"
                        onChange={(e) => {
                          const file = e.currentTarget.files?.[0];
                          e.currentTarget.value = "";
                          void handleSlideImageFile(file);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => slideImageInputRef.current?.click()}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-400/50 bg-gradient-to-br from-indigo-500 to-indigo-800 px-3 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:from-indigo-400 hover:to-indigo-700"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>O&apos;z rasmimni qo&apos;yish</span>
                      </button>
                      {currentSlide.image && (
                        <div
                          role="radiogroup"
                          aria-label="Rasm joylashuvi"
                          className="border-border bg-background flex flex-wrap rounded-xl border p-0.5"
                        >
                          {SLIDE_IMAGE_POSITIONS.filter(
                            (option) => option.id === "left" || option.id === "right"
                          ).map((option) => {
                            const active =
                              slidePhotoLayout(currentSlide.imagePosition).pos === option.id;
                            return (
                              <button
                                key={option.id}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => updateCurrentSlide({ imagePosition: option.id })}
                                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                                  active
                                    ? "bg-indigo-500/25 text-indigo-100 ring-1 ring-indigo-400/50"
                                    : "text-foreground-muted hover:text-foreground"
                                }`}
                              >
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {currentSlide.autoImage &&
                        currentSlide.image?.url !== currentSlide.autoImage.url && (
                          <button
                            type="button"
                            onClick={() => updateCurrentSlide({ image: currentSlide.autoImage })}
                            className="border-border bg-surface-elevated text-foreground-secondary hover:text-foreground flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Avtomatik rasm</span>
                          </button>
                        )}
                      {currentSlide.image && (
                        <button
                          type="button"
                          onClick={() => updateCurrentSlide({ image: undefined })}
                          className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 transition-all hover:bg-red-500/20"
                        >
                          <ImageOff className="h-3.5 w-3.5" />
                          <span>Rasmsiz</span>
                        </button>
                      )}
                    </div>

                    {/* Navigation Arrows */}
                    <div className="flex items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => setCurrentSlideIndex((prev) => Math.max(0, prev - 1))}
                        disabled={currentSlideIndex === 0}
                        className="border-border bg-surface-card hover:bg-surface-elevated text-foreground flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-all disabled:opacity-40"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        <span>Oldingi slayd</span>
                      </button>

                      <div className="text-foreground-muted px-2 text-xs font-bold">
                        {currentSlideIndex + 1} / {slides.length}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setCurrentSlideIndex((prev) => Math.min(slides.length - 1, prev + 1))
                        }
                        disabled={currentSlideIndex === slides.length - 1}
                        className="border-border bg-surface-card hover:bg-surface-elevated text-foreground flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-all disabled:opacity-40"
                      >
                        <span>Keyingi slayd</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    {/* SPEAKER NOTES SECTION (Ma'ruzachi Nutqi) */}
                    {showSpeakerNotes && currentSlide.speakerNotes && (
                      <div className="space-y-2 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 shadow-sm sm:p-5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                            <Volume2 className="h-4 w-4" />
                            <span>
                              Ma&apos;ruzachi nutqi (Speaker Speech) — Komissiya oldida
                              so&apos;zlash uchun:
                            </span>
                          </div>
                          <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                            ~1.5 daqiqa
                          </span>
                        </div>
                        <p className="text-foreground/90 border-l-2 border-amber-400 pl-3 text-xs leading-relaxed italic sm:text-sm">
                          &quot;{currentSlide.speakerNotes}&quot;
                        </p>
                      </div>
                    )}

                    {/* SLIDES THUMBNAIL CAROUSEL WITH DYNAMIC ADD BUTTON */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="text-foreground-secondary flex items-center gap-1.5 text-xs font-semibold">
                          <Layers className="text-primary h-3.5 w-3.5" />
                          <span>Barcha slaydlar ({slides.length} ta):</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddNewSlide}
                          className="text-primary flex cursor-pointer items-center gap-1 text-[11px] font-bold hover:underline"
                        >
                          <Plus className="h-3 w-3" />
                          <span>+ Slayd qo&apos;shish</span>
                        </button>
                      </div>

                      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1.5">
                        {slides.map((s, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setCurrentSlideIndex(idx);
                              setIsEditing(false);
                            }}
                            className={`relative min-w-[110px] shrink-0 cursor-pointer overflow-hidden rounded-xl border p-2 text-left transition-all sm:min-w-[130px] ${
                              currentSlideIndex === idx
                                ? "border-primary bg-primary/20 ring-primary shadow-md ring-2"
                                : "border-border bg-surface-card hover:bg-surface-elevated"
                            }`}
                          >
                            <div className="text-foreground-secondary mb-1 flex items-center justify-between text-[10px] font-bold">
                              <span>#{s.slideNumber}</span>
                              <span className="text-foreground-muted max-w-[50%] truncate text-[9px] uppercase">
                                {s.type}
                              </span>
                            </div>
                            <div className="text-foreground truncate text-[10px] font-semibold">
                              {s.title}
                            </div>
                          </button>
                        ))}

                        {/* DYNAMIC "+ QO'SHISH" CARD AT THE END */}
                        <button
                          type="button"
                          onClick={handleAddNewSlide}
                          className="border-primary/40 bg-primary/5 hover:bg-primary/15 text-primary flex min-h-[58px] min-w-[90px] shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed p-2 transition-all"
                          title="Yangi slayd qo'shish"
                        >
                          <Plus className="h-4 w-4" />
                          <span className="text-[10px] font-bold">+ Qo&apos;shish</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* Reset or New Presentation */}
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setSlides([]);
                      setTopic("");
                      setSourceText("");
                      setIsEditing(false);
                    }}
                    className="text-foreground-muted hover:text-foreground inline-flex cursor-pointer items-center gap-1 text-xs font-semibold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Yangi mavzu bo&apos;yicha prezentatsiya yaratish</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Print & PDF Export Global CSS */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 0;
          }
          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background-color: #0b192c !important;
            color: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden;
          }
          .presentation-pdf-deck,
          .presentation-pdf-deck * {
            visibility: visible !important;
          }
          .presentation-pdf-deck {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            display: block !important;
          }
          .presentation-pdf-slide {
            width: 297mm !important;
            height: 210mm !important;
            max-height: 210mm !important;
            margin: 0 !important;
            padding: 16mm 20mm !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            page-break-after: always !important;
            break-after: page !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .presentation-pdf-slide:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }
          nav,
          header,
          footer,
          button,
          form,
          .print\\:hidden {
            display: none !important;
          }
        }
        .presentation-pdf-mode .presentation-pdf-slide {
          box-shadow: none !important;
          border-radius: 0 !important;
          page-break-after: always !important;
          break-after: page !important;
        }
      `}</style>

      {/* Quota Exhaustion / Upgrade Modal */}
      <UpgradeModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        customTitle="AI Limitingiz Tugadi"
        customMessage={
          upgradeErrorMsg ||
          "Prezentatsiya yaratish bo'yicha bepul limitingiz tugadi. Cheksiz slaydlar va ma'ruzachi nutqlari uchun tarifingizni oshiring."
        }
      />
    </div>
  );
}

/** Width : height of a photo placed above or under the slide text. */

export default function PresentationGeneratorPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-background text-foreground flex min-h-screen items-center justify-center">
          <div className="text-foreground-secondary animate-pulse text-sm font-medium">
            Yuklanmoqda...
          </div>
        </div>
      }
    >
      <PresentationContent />
    </Suspense>
  );
}
