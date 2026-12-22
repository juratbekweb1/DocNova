"use client";

import * as React from "react";
import Link from "next/link";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useUzText } from "@/hooks/use-uz-text";

export function PrivacyForm() {
  const { toast } = useToast();
  const tx = useUzText();
  const [isLoading, setIsLoading] = React.useState(false);

  async function handleExport() {
    setIsLoading(true);
    try {
      const response = await fetch("/api/user/export");
      if (!response.ok) throw new Error();
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `docnova-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      toast({
        title: tx("Xatolik", "Error"),
        description: tx(
          "Fayl tayyorlanmadi. Qayta urinib ko‘ring.",
          "The file could not be made. Try again."
        ),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className="p-6">
      <div className="mb-6 flex items-start gap-4">
        <div className="bg-primary/10 text-primary rounded-full p-3">
          <Download className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-lg font-medium">
            {tx("Ma’lumotlarni yuklab olish", "Download your data")}
          </h3>
          <p className="text-foreground-secondary text-sm">
            {tx(
              "Bitta faylda: profilingiz, hujjatlaringiz matni, to‘lovlar, AI Chat yozishmalari, mock test va CV tahlil natijalari (JSON).",
              "One file with your profile, document texts, payments, AI Chat messages, mock test and CV check results (JSON)."
            )}{" "}
            <Link href="/privacy" className="text-primary underline">
              {tx("Maxfiylik siyosati", "Privacy policy")}
            </Link>
          </p>
        </div>
      </div>
      <Button variant="outline" onClick={handleExport} disabled={isLoading}>
        {isLoading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Download className="mr-2 h-4 w-4" />
        )}
        {tx("Yuklab olish", "Download")}
      </Button>
    </Card>
  );
}
