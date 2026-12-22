"use client";

import { PageHeader } from "@/components/shared/page-header";
import { useUzText } from "@/hooks/use-uz-text";

type Text = [uz: string, en: string];

export function SettingsHeader({ title, description }: { title: Text; description: Text }) {
  const tx = useUzText();
  return <PageHeader title={tx(...title)} description={tx(...description)} />;
}
