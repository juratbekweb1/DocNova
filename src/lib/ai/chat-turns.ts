import type { GeminiChatImage, GeminiChatTurn } from "@/lib/gemini";

/** One message may be long (a pasted essay), the whole conversation sent to the model less so. */
export const MAX_CHAT_MESSAGE_CHARS = 8000;
export const MAX_CHAT_CONTEXT_CHARS = 32000;
export const MAX_CHAT_TURNS = 40;

/** Pictures: per message, and in the whole request (the host refuses bodies above 4.5 MB). */
export const MAX_CHAT_IMAGES = 4;
export const MAX_CHAT_CONTEXT_IMAGES = 8;
export const MAX_CHAT_IMAGE_CHARS = 850_000;
export const MAX_CHAT_CONTEXT_IMAGE_CHARS = 3_500_000;

const IMAGE_ONLY_TEXT = "(Savol yozilmagan, faqat rasm yuborildi.)";
const DROPPED_IMAGE_TEXT = "(Bu yerda rasm yuborilgan edi.)";

interface IncomingMessage {
  role?: unknown;
  content?: unknown;
  images?: unknown;
}

/** Reads one `data:image/...;base64,...` picture, or null when it is not an allowed one. */
function toImage(raw: unknown): GeminiChatImage | null {
  if (typeof raw !== "string" || raw.length > MAX_CHAT_IMAGE_CHARS) return null;
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(raw);
  return match ? { mimeType: match[1], data: match[2] } : null;
}

/**
 * Turns the browser's message list into model turns: user/assistant text and the user's
 * pictures, the newest kept within the limits above, opening with a user turn.
 * Returns null when the list is not a valid conversation ending with the user's question.
 */
export function toChatTurns(messages: unknown): GeminiChatTurn[] | null {
  if (!Array.isArray(messages) || messages.length === 0) return null;

  const turns: GeminiChatTurn[] = [];
  for (const raw of messages as IncomingMessage[]) {
    if (!raw || typeof raw.content !== "string") return null;
    if (raw.role !== "user" && raw.role !== "assistant") return null;
    const isUser = raw.role === "user";
    let text = raw.content.trim();

    let images: GeminiChatImage[] = [];
    if (isUser && raw.images !== undefined) {
      if (!Array.isArray(raw.images) || raw.images.length > MAX_CHAT_IMAGES) return null;
      const read = raw.images.map(toImage);
      if (read.includes(null)) return null;
      images = read as GeminiChatImage[];
    }

    if (!text && images.length === 0) continue;
    if (text.length > MAX_CHAT_MESSAGE_CHARS) {
      if (isUser) return null;
      // Our own long answer must not block the next question: its beginning is enough context.
      text = text.slice(0, MAX_CHAT_MESSAGE_CHARS);
    }
    turns.push({
      role: isUser ? "user" : "model",
      text: text || IMAGE_ONLY_TEXT,
      ...(images.length > 0 && { images }),
    });
  }
  if (turns.length === 0 || turns[turns.length - 1].role !== "user") return null;

  const kept: GeminiChatTurn[] = [];
  let chars = 0;
  let imageCount = 0;
  let imageChars = 0;
  for (let i = turns.length - 1; i >= 0 && kept.length < MAX_CHAT_TURNS; i--) {
    const { images, ...turn } = turns[i];
    chars += turn.text.length;
    if (chars > MAX_CHAT_CONTEXT_CHARS && kept.length > 0) break;
    if (!images) {
      kept.unshift(turn);
      continue;
    }
    imageCount += images.length;
    imageChars += images.reduce((sum, image) => sum + image.data.length, 0);
    const fits =
      imageCount <= MAX_CHAT_CONTEXT_IMAGES && imageChars <= MAX_CHAT_CONTEXT_IMAGE_CHARS;
    if (!fits && kept.length === 0) return null;
    kept.unshift(
      fits ? { ...turn, images } : { ...turn, text: `${turn.text}\n${DROPPED_IMAGE_TEXT}` }
    );
  }
  // The model expects the conversation to open with the user.
  while (kept.length > 0 && kept[0].role !== "user") kept.shift();
  return kept;
}
