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

export function slideImageProxyUrl(url: string): string {
  return `/api/slide-image?url=${encodeURIComponent(url)}`;
}

const cache = new Map<string, Promise<HTMLImageElement | null>>();

export function loadSlideImage(url: string | undefined): Promise<HTMLImageElement | null> {
  if (!url || typeof window === "undefined") return Promise.resolve(null);
  let hit = cache.get(url);
  if (!hit) {
    hit = (async () => {
      try {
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

/** Crops the photo to the box ratio and returns a JPEG data URL (for PPTX). */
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
    const { sx, sy, sw, sh } = coverCrop(img.naturalWidth, img.naturalHeight, boxW, boxH);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    const data = canvas.toDataURL("image/jpeg", 0.86);
    canvas.width = 0;
    canvas.height = 0;
    return data;
  } catch {
    return null;
  }
}
