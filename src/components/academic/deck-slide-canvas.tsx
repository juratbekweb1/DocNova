"use client";

import { useEffect, useRef, useState } from "react";
import { drawSlide } from "@/lib/academic/deck/render-canvas";
import { deckTheme } from "@/lib/academic/deck/theme";
import type { PresentationStyle, SlideItem } from "@/lib/academic/deck/types";
import { loadSlideImage, type SlideImagePosition } from "@/lib/academic/slide-image-client";

/**
 * One slide drawn exactly as it will look in the .pptx / .pdf file. The
 * canvas follows its container's width (16:9) and redraws when the slide,
 * style or size changes.
 */
export function DeckSlideCanvas({
  slide,
  index,
  total,
  style,
  author,
  imagePosition,
  className = "",
}: {
  slide: SlideItem;
  index: number;
  total: number;
  style: PresentationStyle;
  author?: string;
  imagePosition?: SlideImagePosition;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [photo, setPhoto] = useState<{ url: string; img: HTMLImageElement } | null>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const photoUrl = slide.image?.url;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let alive = true;
    // Redraw once web fonts are in, so text is measured with the final font.
    const ready = typeof document !== "undefined" && document.fonts ? document.fonts.ready : null;
    Promise.resolve(ready)
      .catch(() => undefined)
      .then(() => alive && setFontsReady(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    if (!photoUrl) return;
    loadSlideImage(photoUrl).then((img) => {
      if (alive && img) setPhoto({ url: photoUrl, img });
    });
    return () => {
      alive = false;
    };
  }, [photoUrl]);

  const img = photo && photo.url === photoUrl ? photo.img : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0) return;
    const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(width * dpr * 0.5625);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawSlide(ctx, slide, {
      index,
      total,
      theme: deckTheme(style),
      author,
      photo: img,
      photoSize: img ? { width: img.naturalWidth, height: img.naturalHeight } : undefined,
      photoSide: imagePosition === "left" ? "left" : "right",
    });
  }, [slide, index, total, style, author, imagePosition, img, width, fontsReady]);

  return (
    <div ref={wrapRef} className={`relative aspect-[16/9] w-full overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`${index + 1}-slayd: ${slide.title}`}
        className="absolute inset-0 h-full w-full"
      />
    </div>
  );
}
