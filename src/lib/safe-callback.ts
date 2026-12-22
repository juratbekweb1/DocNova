/** Same-origin path from ?callbackUrl=, or null. Blocks open redirects such as //evil.example. */
export function safeCallbackPath(raw: string | null | undefined): string | null {
  return raw && /^\/(?![/\\])/.test(raw) ? raw : null;
}
