"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUzText } from "@/hooks/use-uz-text";

async function post(url: string, body?: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "");
  return data;
}

/** The code from an authenticator app, asked after the password at sign-in. */
export function TwoFactorCard({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const tx = useUzText();
  const [dialog, setDialog] = React.useState<"setup" | "disable" | null>(null);
  const [setup, setSetup] = React.useState<{ secret: string; qrCodeUrl: string } | null>(null);
  const [backupCodes, setBackupCodes] = React.useState<string[]>([]);
  const [code, setCode] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isBusy, setIsBusy] = React.useState(false);

  async function run(action: () => Promise<void>) {
    setIsBusy(true);
    setError(null);
    try {
      await action();
    } catch (caught) {
      const reason = (caught as Error).message;
      setError(
        reason === "Invalid token" || reason === "Invalid TOTP token"
          ? tx(
              "Kod noto‘g‘ri yoki eskirgan. Yangi kodni kiriting.",
              "The code is wrong or old. Enter a new one."
            )
          : reason === "Invalid password"
            ? tx("Parol noto‘g‘ri.", "Wrong password.")
            : tx("Bajarilmadi. Qayta urinib ko‘ring.", "Something went wrong. Try again.")
      );
    } finally {
      setIsBusy(false);
    }
  }

  function close() {
    setDialog(null);
    setSetup(null);
    setBackupCodes([]);
    setCode("");
    setPassword("");
    setError(null);
    router.refresh();
  }

  function openSetup() {
    setDialog("setup");
    void run(async () => setSetup(await post("/api/user/2fa/generate")));
  }

  const confirmSetup = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const data = await post("/api/user/2fa/verify", { token: code.trim() });
      setBackupCodes(data.backupCodes);
    });
  };

  const confirmDisable = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await post("/api/user/2fa/disable", { token: code.trim(), password });
      close();
    });
  };

  const codeField = (
    <div className="space-y-2">
      <Label htmlFor="two-factor-code">{tx("Ilovadagi 6 xonali kod", "6-digit app code")}</Label>
      <Input
        id="two-factor-code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="123456"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        className="text-center text-lg tracking-widest"
      />
    </div>
  );

  const errorText = error && (
    <p role="alert" className="text-error text-sm">
      {error}
    </p>
  );

  return (
    <Card className="p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <div
            className={`rounded-full p-3 ${enabled ? "bg-green-500/10 text-green-500" : "bg-yellow-500/10 text-yellow-500"}`}
          >
            {enabled ? <ShieldCheck className="h-6 w-6" /> : <ShieldAlert className="h-6 w-6" />}
          </div>
          <div>
            <h3 className="text-lg font-medium">
              {tx("Ikki bosqichli himoya", "Two-factor authentication")}
              {enabled && <span className="text-green-500"> · {tx("yoqilgan", "on")}</span>}
            </h3>
            <p className="text-foreground-secondary text-sm">
              {tx(
                "Parol bilan kirganda telefoningizdagi ilova bergan kod ham so‘raladi.",
                "Signing in with your password also asks for a code from an app on your phone."
              )}
            </p>
          </div>
        </div>
        {enabled ? (
          <Button
            variant="outline"
            className="text-error border-error/50 hover:bg-error/10"
            onClick={() => setDialog("disable")}
          >
            {tx("O‘chirish", "Turn off")}
          </Button>
        ) : (
          <Button onClick={openSetup}>{tx("Yoqish", "Turn on")}</Button>
        )}
      </div>

      <Dialog open={dialog === "setup"} onOpenChange={(open) => !open && close()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          {backupCodes.length > 0 ? (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle>{tx("Himoya yoqildi", "Protection is on")}</DialogTitle>
                <DialogDescription>
                  {tx(
                    "Bu zaxira kodlarni saqlab qo‘ying. Telefoningiz yo‘qolsa, faqat shular bilan kira olasiz. Har biri bir marta ishlaydi va qayta ko‘rsatilmaydi.",
                    "Save these backup codes. If you lose your phone, only they let you in. Each works once and they are not shown again."
                  )}
                </DialogDescription>
              </DialogHeader>
              <div
                data-uz-keep
                className="bg-muted grid grid-cols-2 gap-2 rounded-md p-4 font-mono text-sm"
              >
                {backupCodes.map((backupCode) => (
                  <span key={backupCode}>{backupCode}</span>
                ))}
              </div>
              <Button className="w-full" onClick={close}>
                {tx("Saqlab qo‘ydim", "I saved them")}
              </Button>
            </div>
          ) : (
            <form onSubmit={confirmSetup} className="space-y-4">
              <DialogHeader>
                <DialogTitle>
                  {tx("Ikki bosqichli himoyani yoqish", "Turn on two-factor authentication")}
                </DialogTitle>
                <DialogDescription>
                  {tx(
                    "Google Authenticator ilovasi bilan QR kodni skaner qiling va u ko‘rsatgan kodni kiriting.",
                    "Scan the QR code with Google Authenticator and enter the code it shows."
                  )}
                </DialogDescription>
              </DialogHeader>
              {setup ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={setup.qrCodeUrl}
                    alt={tx("QR kod", "QR code")}
                    className="mx-auto h-48 w-48 rounded-lg"
                  />
                  <p className="text-foreground-secondary text-center text-xs">
                    {tx(
                      "Skaner qila olmasangiz, bu kalitni ilovaga yozing:",
                      "Cannot scan? Type this key into the app:"
                    )}
                    <code data-uz-keep className="text-foreground mt-1 block break-all">
                      {setup.secret}
                    </code>
                  </p>
                  {codeField}
                </>
              ) : (
                isBusy && <Loader2 className="text-primary mx-auto h-8 w-8 animate-spin" />
              )}
              {errorText}
              <Button
                type="submit"
                className="w-full"
                disabled={!setup || code.trim().length < 6 || isBusy}
              >
                {tx("Tasdiqlash", "Confirm")}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "disable"} onOpenChange={(open) => !open && close()}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={confirmDisable} className="space-y-4">
            <DialogHeader>
              <DialogTitle>
                {tx("Ikki bosqichli himoyani o‘chirish", "Turn off two-factor authentication")}
              </DialogTitle>
              <DialogDescription>
                {tx(
                  "Tasdiqlash uchun parol va ilovadagi kodni kiriting.",
                  "Enter your password and the app code to confirm."
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="two-factor-password">{tx("Parol", "Password")}</Label>
              <Input
                id="two-factor-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {codeField}
            {errorText}
            <Button
              type="submit"
              variant="destructive"
              className="w-full"
              disabled={!password || code.trim().length < 6 || isBusy}
            >
              {tx("O‘chirish", "Turn off")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
