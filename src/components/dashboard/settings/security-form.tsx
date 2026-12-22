"use client";

import * as React from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUzText } from "@/hooks/use-uz-text";
import { signOutTo } from "@/lib/sign-out-to";
import { TwoFactorCard } from "./two-factor-card";

export function SecurityForm({
  hasPassword,
  twoFactorEnabled,
}: {
  hasPassword: boolean;
  twoFactorEnabled: boolean;
}) {
  const tx = useUzText();

  if (!hasPassword) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-medium">
          {tx("Siz Google orqali kirasiz", "You sign in with Google")}
        </h3>
        <p className="text-foreground-secondary mt-1 text-sm">
          {tx(
            "Bu hisobda alohida parol yo‘q. Parol va himoyani Google hisobingizda sozlaysiz.",
            "This account has no password of its own. Manage your password and protection in your Google account."
          )}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <TwoFactorCard enabled={twoFactorEnabled} />
      <PasswordCard />
    </div>
  );
}

function PasswordCard() {
  const tx = useUzText();
  const [current, setCurrent] = React.useState("");
  const [next, setNext] = React.useState("");
  const [repeat, setRepeat] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (next.length < 8) {
      setError(
        tx(
          "Yangi parol kamida 8 ta belgi bo‘lsin.",
          "The new password needs at least 8 characters."
        )
      );
      return;
    }
    if (next !== repeat) {
      setError(tx("Yangi parollar bir xil emas.", "The new passwords do not match."));
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/user/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(
          data.error === "Invalid current password"
            ? tx("Hozirgi parol noto‘g‘ri.", "The current password is wrong.")
            : tx("Saqlanmadi. Qayta urinib ko‘ring.", "Could not save. Try again.")
        );
        setIsSaving(false);
        return;
      }
      // The change ended every session, this one too: sign in again with the new password.
      await signOutTo("/login");
    } catch {
      setError(tx("Saqlanmadi. Qayta urinib ko‘ring.", "Could not save. Try again."));
      setIsSaving(false);
    }
  }

  const field = (
    id: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
    autoComplete: string
  ) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="password"
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );

  return (
    <Card className="p-6">
      <div className="mb-6 flex items-start gap-4">
        <div className="bg-primary/10 text-primary rounded-full p-3">
          <KeyRound className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-lg font-medium">{tx("Parolni almashtirish", "Change password")}</h3>
          <p className="text-foreground-secondary text-sm">
            {tx(
              "Parol almashgach, barcha qurilmalardan chiqasiz va yangi parol bilan qayta kirasiz.",
              "After the change you are signed out everywhere and sign in with the new password."
            )}
          </p>
        </div>
      </div>
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {field(
          "current-password",
          tx("Hozirgi parol", "Current password"),
          current,
          setCurrent,
          "current-password"
        )}
        {field("new-password", tx("Yangi parol", "New password"), next, setNext, "new-password")}
        {field(
          "repeat-password",
          tx("Yangi parolni takrorlang", "Repeat the new password"),
          repeat,
          setRepeat,
          "new-password"
        )}
        {error && (
          <p role="alert" className="text-error text-sm">
            {error}
          </p>
        )}
        <Button type="submit" disabled={isSaving || !current || !next || !repeat}>
          {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {tx("Parolni almashtirish", "Change password")}
        </Button>
      </form>
    </Card>
  );
}
