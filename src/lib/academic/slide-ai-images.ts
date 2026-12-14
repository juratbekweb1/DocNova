/**
 * Slide illustrations drawn by a Gemini image model, one per slide, from the slide's own
 * title and photo phrase. Off unless SLIDE_AI_IMAGES=on: every picture is billed, and the
 * free API tier allows none. Any failure returns null and the slide keeps its stock photo.
 */
import type { SlideImage } from "./slide-images";

const API = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-3.1-flash-image";
/** Pictures per deck: the cover, section slides, then the first photo slides. */
export const MAX_AI_IMAGES = 8;
/** After a quota or key error, no new attempts for this long. */
const PAUSE_MS = 10 * 60_000;

let pausedUntil = 0;

export function aiImagesEnabled(): boolean {
  return (
    ["on", "1", "true"].includes((process.env.SLIDE_AI_IMAGES || "").trim().toLowerCase()) &&
    Boolean(process.env.GEMINI_API_KEY?.trim()) &&
    Date.now() >= pausedUntil
  );
}

/** Test hook: forget an earlier quota pause. */
export function resetAiImagePause(): void {
  pausedUntil = 0;
}

export interface AiImageRequest {
  topic: string;
  title: string;
  /** English photo phrase the AI wrote for the slide. */
  query: string;
  kind: "title" | "section" | "content";
}

/** What the picture must show: the slide's own subject, never generic decoration. */
export function buildImagePrompt(req: AiImageRequest): string {
  const role =
    req.kind === "title"
      ? "the cover of the presentation, showing the subject as a whole"
      : req.kind === "section"
        ? "the opening slide of a chapter"
        : "a slide, next to its text, so it must show exactly what the slide explains";
  return [
    `Realistic editorial photograph for ${role}.`,
    `Presentation topic: "${req.topic}".`,
    `Slide title: "${req.title}".`,
    `Show: ${req.query}.`,
    "Concrete scene that a viewer understands at a glance, people or objects doing what the slide describes.",
    "Natural light, high detail, professional composition, calm deep blue and teal tones.",
    "No text, no letters, no numbers, no captions, no logos, no watermark, no borders.",
  ].join(" ");
}

interface GeminiImageReply {
  candidates?: { content?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] } }[];
}

/** JPEG data URL about 1280 px wide; the original when it cannot be re-encoded. */
async function compress(
  data: Buffer,
  mime: string
): Promise<{ url: string; w: number; h: number }> {
  try {
    const sharp = (await import("sharp")).default;
    const out = await sharp(data)
      .resize({ width: 1280, withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    return {
      url: `data:image/jpeg;base64,${out.data.toString("base64")}`,
      w: out.info.width,
      h: out.info.height,
    };
  } catch {
    return { url: `data:${mime};base64,${data.toString("base64")}`, w: 1344, h: 768 };
  }
}

/** One picture, or null on any failure (timeouts, quota, safety blocks). */
export async function generateSlideImage(
  req: AiImageRequest,
  timeoutMs: number
): Promise<SlideImage | null> {
  if (!aiImagesEnabled() || timeoutMs < 5_000) return null;
  const model = (process.env.SLIDE_AI_IMAGE_MODEL || DEFAULT_MODEL).trim();
  const key = (process.env.GEMINI_API_KEY || "").trim();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildImagePrompt(req) }] }],
        generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } },
      }),
      signal: ctrl.signal,
    });
    if (res.status === 429 || res.status === 403 || res.status === 401) {
      // No quota or no access: stop trying for a while instead of failing every slide.
      pausedUntil = Date.now() + PAUSE_MS;
      console.warn(`[SLIDE_AI_IMAGE] ${model} refused (${res.status}); pausing AI pictures`);
      return null;
    }
    if (!res.ok) return null;
    const json = (await res.json()) as GeminiImageReply;
    const part = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    const data = part?.inlineData?.data;
    if (!data) return null;
    const img = await compress(
      Buffer.from(data, "base64"),
      part?.inlineData?.mimeType || "image/png"
    );
    return { url: img.url, width: img.w, height: img.h, credit: "AI rasm", source: "ai" };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Pictures for the slides that show one (`wanted`), at most MAX_AI_IMAGES: the cover and
 * section slides first, then content slides in order. Returns null for every other slide.
 */
export async function generateSlideImages(
  slides: { title: string; type: string; query: string }[],
  wanted: boolean[],
  topic: string,
  timeoutMs: number
): Promise<(SlideImage | null)[]> {
  const out: (SlideImage | null)[] = slides.map(() => null);
  if (!aiImagesEnabled()) return out;
  const order = slides
    .map((s, i) => ({ s, i }))
    .filter(({ s, i }) => wanted[i] && s.query)
    .sort((a, b) => rank(a.s.type) - rank(b.s.type) || a.i - b.i)
    .slice(0, MAX_AI_IMAGES);
  await Promise.all(
    order.map(async ({ s, i }) => {
      out[i] = await generateSlideImage(
        {
          topic,
          title: s.title,
          query: s.query,
          kind: s.type === "title" ? "title" : s.type === "section" ? "section" : "content",
        },
        timeoutMs
      );
    })
  );
  return out;
}

function rank(type: string): number {
  return type === "title" ? 0 : type === "section" ? 1 : 2;
}
