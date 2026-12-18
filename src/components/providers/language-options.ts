import type { Lang } from "./language-provider";
import type { UzScript } from "@/lib/uzbek-new-alphabet";

export interface LanguageOption {
  /** Unique key for the menu row. */
  id: string;
  lang: Lang;
  uzScript: UzScript;
  /** Short code shown on the switcher button. */
  code: string;
  label: string;
  /** BCP-47 tag of the label itself, so the alphabet converter leaves it alone. */
  labelLang: string;
  badge?: string;
}

/** Interface languages, shared by every language switcher. */
export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { id: "uz", lang: "uz", uzScript: "old", code: "UZ", label: "O'zbek", labelLang: "uz" },
  {
    id: "uz-new",
    lang: "uz",
    uzScript: "new",
    code: "ÖZ",
    label: "Özbek",
    labelLang: "uz",
    badge: "yangi imlo",
  },
  { id: "ru", lang: "ru", uzScript: "old", code: "RU", label: "Русский", labelLang: "ru" },
  { id: "en", lang: "en", uzScript: "old", code: "EN", label: "English", labelLang: "en" },
  { id: "tr", lang: "tr", uzScript: "old", code: "TR", label: "Türkçe", labelLang: "tr" },
];

export function findLanguageOption(lang: Lang, uzScript: UzScript): LanguageOption {
  return (
    LANGUAGE_OPTIONS.find((o) => o.lang === lang && (lang !== "uz" || o.uzScript === uzScript)) ??
    LANGUAGE_OPTIONS[0]
  );
}
