import { downloadAcademicDocx } from "@/lib/docx-download-client";
import type { SavedWork } from "@/lib/saved-works";

/** Makes the Word file of a saved work, the same way its own page does. */
export function downloadSavedWork({ title, markdown, details }: SavedWork) {
  const { language, ...rest } = details;
  const known = (["uz", "uz-cyrl", "ru", "en"] as const).find((code) => code === language);
  // Empty fields are left out, so the export fills in its own defaults.
  const filled = Object.fromEntries(Object.entries(rest).filter(([, value]) => value));
  return downloadAcademicDocx({
    topic: title,
    markdownContent: markdown,
    ...filled,
    language: known ?? "uz",
  });
}
