"use client";

import { useState } from "react";
import { useLanguage } from "@/components/providers/language-provider";
import type { UzScript } from "@/lib/uzbek-new-alphabet";

/**
 * Uzbek Latin spelling of a document being generated ("old" 1995 or "new" 2026).
 * Starts from the interface choice, so a user who reads the site in the new
 * alphabet gets new-alphabet documents by default; the form can change it.
 */
export function useDocUzScript() {
  const { isNewUz } = useLanguage();
  return useState<UzScript>(isNewUz ? "new" : "old");
}
