import { AiFairShareError } from "@/lib/ai/fair-share";
import { CANDIDATE_MODELS } from "@/lib/gemini";

/** Pauses before each try of the fast model. */
const FAST_TRIES_MS = [0, 1500, 4000];
/** Pauses before each try of every model. */
const ALL_TRIES_MS = [0, 8000];
const BUDGET_MS = 52_000;
const LAST_TRY_MS = 20_000;

/**
 * Tries the fast model a few times, then every model. The fast model refuses at once when it is
 * overloaded and is usually back within seconds, while the fallback model can take 20s or more.
 * Everything together stays under a 60s route.
 */
export async function withFastRetries<T>(
  call: (options: { models?: string[]; timeoutMs: number; maxRetries: number }) => Promise<T>,
  fastTimeoutMs = 15_000
): Promise<T> {
  const deadline = Date.now() + BUDGET_MS;
  for (const pause of FAST_TRIES_MS) {
    if (pause) await new Promise((resolve) => setTimeout(resolve, pause));
    // Keep enough time for the last try below.
    const timeoutMs = Math.min(fastTimeoutMs, deadline - Date.now() - LAST_TRY_MS);
    if (timeoutMs < 5_000) break;
    try {
      return await call({ models: CANDIDATE_MODELS.slice(0, 1), timeoutMs, maxRetries: 0 });
    } catch (error) {
      if (error instanceof AiFairShareError) throw error;
    }
  }

  let lastError: unknown;
  for (const pause of ALL_TRIES_MS) {
    // When every model refuses at once, there is time left for another try.
    if (pause) {
      if (deadline - Date.now() < pause + 10_000) break;
      await new Promise((resolve) => setTimeout(resolve, pause));
    }
    try {
      return await call({ timeoutMs: deadline - Date.now(), maxRetries: 0 });
    } catch (error) {
      if (error instanceof AiFairShareError) throw error;
      lastError = error;
    }
  }
  throw lastError;
}
