import { MAX_CHAT_IMAGE_CHARS } from "./chat-turns";

/** Tried in order until the picture is small enough; the first keeps small handwriting legible. */
const STEPS = [
  { side: 1600, quality: 0.82 },
  { side: 1600, quality: 0.65 },
  { side: 1280, quality: 0.65 },
  { side: 1024, quality: 0.55 },
];

export function isPicture(file: File): boolean {
  return (
    file.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|hei[cf]|bmp|avif)$/i.test(file.name)
  );
}

/** Shrinks a chosen picture in the browser to a JPEG data URL the chat can send. */
export async function readChatImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx || !img.naturalWidth) throw new Error("unreadable picture");
    for (const { side, quality } of STEPS) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.fillStyle = "#fff"; // a transparent PNG would otherwise turn black
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/jpeg", quality);
      if (data.startsWith("data:image/jpeg") && data.length <= MAX_CHAT_IMAGE_CHARS) return data;
    }
    throw new Error("picture too large");
  } finally {
    URL.revokeObjectURL(url);
  }
}
