import type { GeminiChatTurn } from "@/lib/gemini";

/** One message may be long (a pasted essay), the whole conversation sent to the model less so. */
export const MAX_CHAT_MESSAGE_CHARS = 8000;
export const MAX_CHAT_CONTEXT_CHARS = 32000;
export const MAX_CHAT_TURNS = 40;

interface IncomingMessage {
  role?: unknown;
  content?: unknown;
}

/**
 * Turns the browser's message list into model turns: only user/assistant text, the newest
 * turns kept within MAX_CHAT_TURNS and MAX_CHAT_CONTEXT_CHARS, opening with a user turn.
 * Returns null when the list is not a valid conversation ending with the user's question.
 */
export function toChatTurns(messages: unknown): GeminiChatTurn[] | null {
  if (!Array.isArray(messages) || messages.length === 0) return null;

  const turns: GeminiChatTurn[] = [];
  for (const raw of messages as IncomingMessage[]) {
    if (!raw || typeof raw.content !== "string") return null;
    if (raw.role !== "user" && raw.role !== "assistant") return null;
    const text = raw.content.trim();
    if (!text) continue;
    if (text.length > MAX_CHAT_MESSAGE_CHARS) return null;
    turns.push({ role: raw.role === "user" ? "user" : "model", text });
  }
  if (turns.length === 0 || turns[turns.length - 1].role !== "user") return null;

  const kept: GeminiChatTurn[] = [];
  let chars = 0;
  for (let i = turns.length - 1; i >= 0 && kept.length < MAX_CHAT_TURNS; i--) {
    chars += turns[i].text.length;
    if (chars > MAX_CHAT_CONTEXT_CHARS && kept.length > 0) break;
    kept.unshift(turns[i]);
  }
  // The model expects the conversation to open with the user.
  while (kept.length > 0 && kept[0].role !== "user") kept.shift();
  return kept;
}
