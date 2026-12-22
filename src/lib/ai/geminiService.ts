import { CANDIDATE_MODELS, getGeminiModel } from "./gemini";
import { AI_PROMPTS } from "./prompts";

async function generateWithFallback(prompt: string): Promise<string> {
  for (const modelName of CANDIDATE_MODELS) {
    try {
      const model = getGeminiModel(modelName);
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      if (text && text.trim().length > 0) {
        return text;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`GeminiService attempt with ${modelName} failed:`, msg);
    }
  }
  throw new Error("All candidate models failed or API unavailable.");
}

export async function generateChatResponse(message: string): Promise<string> {
  try {
    const prompt = `${AI_PROMPTS.NOVA_SYSTEM}\n\nUser: ${message}`;
    return await generateWithFallback(prompt);
  } catch (error) {
    console.warn("generateChatResponse fallback:", error);
    return "Assalomu alaykum! Men Novaman. Savolingiz qabul qilindi. DocNova bo'yicha qanday yordam kerak bo'lsa, bemalol murojaat qiling!";
  }
}
