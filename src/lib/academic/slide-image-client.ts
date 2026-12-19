/**
 * Browser helpers that load slide photos for the PDF/PPTX export.
 * Photos go through the same-origin proxy (/api/slide-image) so the canvas
 * stays readable. Every helper resolves to null on failure.
 */

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/** Source rectangle that fills a box of boxW x boxH without stretching ("cover"). */
export function coverCrop(imgW: number, imgH: number, boxW: number, boxH: number): CropRect {
  if (imgW <= 0 || imgH <= 0 || boxW <= 0 || boxH <= 0) {
    return { sx: 0, sy: 0, sw: Math.max(0, imgW), sh: Math.max(0, imgH) };
  }
  const boxRatio = boxW / boxH;
  const imgRatio = imgW / imgH;
  if (imgRatio > boxRatio) {
    const sw = imgH * boxRatio;
    return { sx: (imgW - sw) / 2, sy: 0, sw, sh: imgH };
  }
  const sh = imgW / boxRatio;
  return { sx: 0, sy: (imgH - sh) / 2, sw: imgW, sh };
}

/**
 * Share of the picture that "cover" may cut away. A photo cropped by a fifth still reads well;
 * a table, chart or diagram cut more than that loses its edge labels (the "Innovative",
 * "Advanced"... row names of a risk table were cut in half).
 */
export const MAX_COVER_LOSS = 0.2;

/** True when filling the box would cut away more of the picture than MAX_COVER_LOSS. */
export function needsContain(imgW: number, imgH: number, boxW: number, boxH: number): boolean {
  if (imgW <= 0 || imgH <= 0 || boxW <= 0 || boxH <= 0) return false;
  const c = coverCrop(imgW, imgH, boxW, boxH);
  return 1 - (c.sw * c.sh) / (imgW * imgH) > MAX_COVER_LOSS;
}

/** Where the whole picture sits, centred, inside the box ("contain"). */
export function containRect(
  imgW: number,
  imgH: number,
  boxW: number,
  boxH: number
): { dx: number; dy: number; dw: number; dh: number } {
  const scale = Math.min(boxW / imgW, boxH / imgH);
  const dw = imgW * scale;
  const dh = imgH * scale;
  return { dx: (boxW - dw) / 2, dy: (boxH - dh) / 2, dw, dh };
}

/**
 * Draws a slide picture into the box at (x, y, w, h). Photos fill the box; a picture that would
 * lose its edges is shown whole, on a blurred, darkened copy of itself so the box has no bare
 * bands. The blur is a down- and up-scale, which works in every browser (ctx.filter does not).
 */
export function drawFittedPhoto(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  imgW: number,
  imgH: number,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const crop = coverCrop(imgW, imgH, w, h);
  if (!needsContain(imgW, imgH, w, h)) {
    ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, x, y, w, h);
    return;
  }
  ctx.save();
  try {
    const tiny = document.createElement("canvas");
    tiny.width = 24;
    tiny.height = Math.max(1, Math.round((24 * h) / w));
    const tctx = tiny.getContext("2d");
    if (tctx) {
      tctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, tiny.width, tiny.height);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(tiny, x, y, w, h);
    }
  } catch {
    // No blurred backdrop: the plain fill below still frames the picture.
  }
  ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
  ctx.fillRect(x, y, w, h);
  const r = containRect(imgW, imgH, w, h);
  ctx.drawImage(img, 0, 0, imgW, imgH, x + r.dx, y + r.dy, r.dw, r.dh);
  ctx.restore();
}

export function slideImageProxyUrl(url: string): string {
  return `/api/slide-image?url=${encodeURIComponent(url)}`;
}

/** Where a slide's photo sits relative to its bullet points. */
export type SlideImagePosition = "left" | "right" | "top" | "bottom";

export const SLIDE_IMAGE_POSITIONS: { id: SlideImagePosition; label: string }[] = [
  { id: "left", label: "Chapda" },
  { id: "right", label: "O‘ngda" },
  { id: "top", label: "Tepada" },
  { id: "bottom", label: "Matn tagida" },
];

/** A photo the user picked from their own device: kept in the browser as a data URL. */
function isLocalImageUrl(url: string): boolean {
  return url.startsWith("data:image/") || url.startsWith("blob:");
}

/**
 * Reads a photo the user picked, scales it down to at most `maxSide` pixels and
 * returns it as a JPEG data URL. The photo never leaves the browser.
 * Rejects with a readable (Uzbek) message when the file is not a usable image.
 */
export async function fileToSlideImage(
  file: File,
  maxSide = 1600
): Promise<{ url: string; width: number; height: number }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Faqat rasm faylini tanlang (JPG, PNG yoki WEBP).");
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error("Rasm juda katta (25 MB dan oshmasin).");
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = objectUrl;
    try {
      await img.decode();
    } catch {
      throw new Error("Bu rasmni ochib bo‘lmadi. JPG yoki PNG formatdagi rasm tanlang.");
    }
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Rasmni tayyorlab bo‘lmadi.");
    ctx.drawImage(img, 0, 0, width, height);
    const url = canvas.toDataURL("image/jpeg", 0.88);
    canvas.width = 0;
    canvas.height = 0;
    return { url, width, height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const cache = new Map<string, Promise<HTMLImageElement | null>>();

export function loadSlideImage(url: string | undefined): Promise<HTMLImageElement | null> {
  if (!url || typeof window === "undefined") return Promise.resolve(null);
  let hit = cache.get(url);
  if (!hit) {
    hit = (async () => {
      try {
        // The user's own photo is already in the browser: no proxy needed.
        if (isLocalImageUrl(url)) {
          const local = new Image();
          local.decoding = "async";
          local.src = url;
          await local.decode();
          return local.naturalWidth > 0 ? local : null;
        }
        const res = await fetch(slideImageProxyUrl(url));
        if (!res.ok) return null;
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.decoding = "async";
        img.src = objectUrl;
        await img.decode();
        return img.naturalWidth > 0 ? img : null;
      } catch {
        return null;
      }
    })();
    cache.set(url, hit);
    // A failed load may succeed later (e.g. network blip): don't cache nulls.
    hit.then((img) => {
      if (!img) cache.delete(url);
    });
  }
  return hit;
}

/** Fits the photo to the box ratio (see drawFittedPhoto) and returns a JPEG data URL (for PPTX). */
export function cropToJpegDataUrl(
  img: HTMLImageElement,
  boxW: number,
  boxH: number,
  maxWidth = 1000
): string | null {
  try {
    const outW = Math.round(Math.min(maxWidth, img.naturalWidth));
    const outH = Math.round((outW * boxH) / boxW);
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    drawFittedPhoto(ctx, img, img.naturalWidth, img.naturalHeight, 0, 0, outW, outH);
    const data = canvas.toDataURL("image/jpeg", 0.86);
    canvas.width = 0;
    canvas.height = 0;
    return data;
  } catch {
    return null;
  }
}
