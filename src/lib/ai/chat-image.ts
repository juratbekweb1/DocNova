import { MAX_CHAT_IMAGE_CHARS } from "./chat-turns";

/**
 * Tried in order until the picture is light: many students send it over a slow connection.
 * Sharpness goes before size, since small handwriting is lost first when the size drops.
 */
const STEPS = [
  { side: 1600, quality: 0.7 },
  { side: 1600, quality: 0.5 },
  { side: 1400, quality: 0.45 },
  { side: 1200, quality: 0.45 },
];
const LIGHT_CHARS = 200_000;

/** WebP is about a third lighter; browsers that cannot write it (Safari) answer with a PNG. */
function encode(canvas: HTMLCanvasElement, quality: number): string {
  const webp = canvas.toDataURL("image/webp", quality);
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", quality);
}

export function isPicture(file: File): boolean {
  return (
    file.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|hei[cf]|bmp|avif)$/i.test(file.name)
  );
}

/** Shrinks a chosen picture in the browser to a light data URL the chat can send. */
export async function readChatImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx || !img.naturalWidth) throw new Error("unreadable picture");
    let data = "";
    for (const { side, quality } of STEPS) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.fillStyle = "#fff"; // a transparent PNG would otherwise turn black
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      data = encode(canvas, quality);
      if (data.length <= LIGHT_CHARS) break;
    }
    if (/^data:image\/(webp|jpeg)/.test(data) && data.length <= MAX_CHAT_IMAGE_CHARS) return data;
    throw new Error("picture too large");
  } finally {
    URL.revokeObjectURL(url);
  }
}
