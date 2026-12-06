/**
 * Gemini Standard (paid tier) text prices, USD per 1M tokens, from
 * https://aistudio.google.com/docs/pricing (checked 2026-12-07). Output includes thinking tokens.
 * Re-check that page when Google announces a change; a model not listed here uses the primary
 * model's price, so the estimate stays in the right range instead of dropping to zero.
 */
type Rate = { input: number; output: number };

const PRICE_STEP_2027 = Date.UTC(2027, 0, 1);

function rateFor(model: string, at: Date): Rate {
  const name = model.trim().toLowerCase();
  // 3.6 Flash and 3.8 Flash share one price, which doubles on 2027-01-01. gemini-3.5-flash and
  // gemini-3.7-flash are routed by Google to these models and billed the same way.
  if (/^gemini-3\.[5-8]-flash$/.test(name)) {
    return at.getTime() >= PRICE_STEP_2027
      ? { input: 1.5, output: 7.5 }
      : { input: 0.75, output: 3.75 };
  }
  if (name === "gemini-3.1-flash-lite") return { input: 0.25, output: 1.5 };
  // gemini-3.5-flash-lite and anything unknown.
  return { input: 0.3, output: 2.5 };
}

export function estimateGeminiCostUsd(
  model: string,
  inputTokens: number,
  outputTokens: number,
  at: Date = new Date()
): number {
  const rate = rateFor(model, at);
  return (inputTokens / 1_000_000) * rate.input + (outputTokens / 1_000_000) * rate.output;
}
