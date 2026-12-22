"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useUzText } from "@/hooks/use-uz-text";

export function TelegramIntegration({
  isLinked,
  telegramUsername,
}: {
  isLinked: boolean;
  telegramUsername?: string | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const tx = useUzText();
  const [isUnlinking, setIsUnlinking] = useState(false);

  async function handleUnlink() {
    setIsUnlinking(true);
    try {
      const response = await fetch("/api/user/telegram-unlink", { method: "POST" });
      if (!response.ok) throw new Error();
      router.refresh();
    } catch {
      toast({
        title: tx("Xatolik", "Error"),
        description: tx("Uzilmadi. Qayta urinib ko‘ring.", "Could not disconnect. Try again."),
        variant: "destructive",
      });
    } finally {
      setIsUnlinking(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="rounded-full bg-blue-900/30 p-3 text-blue-400">
          <Send className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-lg font-medium">{tx("Telegram bot", "Telegram bot")}</h3>
          <p className="text-foreground-secondary text-sm">
            {isLinked
              ? telegramUsername
                ? `${tx("Ulangan", "Connected")}: @${telegramUsername}`
                : tx("Hisobingiz Telegram’ga ulangan.", "Your account is connected to Telegram.")
              : tx(
                  "Botni oching, “Start” tugmasini bosing va bot bergan havola orqali hisobingizni ulang.",
                  "Open the bot, press Start and connect your account with the link it sends."
                )}
          </p>
        </div>
      </div>

      <div className="border-t pt-4">
        {isLinked ? (
          <Button variant="destructive" onClick={handleUnlink} disabled={isUnlinking}>
            {isUnlinking && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {tx("Telegram’ni uzish", "Disconnect Telegram")}
          </Button>
        ) : (
          <Button
            variant="outline"
            onClick={() =>
              window.open("https://t.me/DocNovaAI_bot", "_blank", "noopener,noreferrer")
            }
          >
            {tx("Botni ochish", "Open the bot")} <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
