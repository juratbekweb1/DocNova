/** Shared by the mock interview page and its API. */
export const INTERVIEW_QUESTIONS = 5;
export const MAX_ANSWER_CHARS = 3000;

export type ReadinessLevel = "low" | "medium" | "high";

export function readinessLevel(score: number): ReadinessLevel {
  if (score >= 75) return "high";
  return score >= 50 ? "medium" : "low";
}
