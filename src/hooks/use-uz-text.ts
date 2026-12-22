import { useLanguage } from "@/components/providers/language-provider";

/** Picks the Uzbek text when the site is in Uzbek, and the English one otherwise. */
export function useUzText() {
  const { lang } = useLanguage();
  return (uz: string, en: string) => (lang === "uz" ? uz : en);
}
