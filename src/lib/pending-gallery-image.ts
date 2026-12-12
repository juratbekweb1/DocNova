/**
 * Hands a photo picked on one page to the image-topic parser on the next page.
 *
 * A browser opens the gallery only straight from a tap, so the picker has to open on the
 * page where the user tapped. The chosen file is kept in memory here and the parser takes
 * it after the client-side navigation. A full page reload drops it, which is fine: the
 * target page still opens in image mode and the user can pick the photo again.
 */
let pendingImage: { file: File; at: number } | null = null;

/** A photo older than this was never picked up (navigation failed) and is dropped. */
const MAX_AGE_MS = 2 * 60 * 1000;

export function setPendingGalleryImage(file: File): void {
  pendingImage = { file, at: Date.now() };
}

/** Returns the waiting photo once and clears it, so only one parser processes it. */
export function takePendingGalleryImage(now: number = Date.now()): File | null {
  const entry = pendingImage;
  pendingImage = null;
  if (!entry || now - entry.at > MAX_AGE_MS) return null;
  return entry.file;
}
