"use client";

import * as React from "react";
import { AlertTriangle, Loader2, Mail } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUzText } from "@/hooks/use-uz-text";
import { signOutTo } from "@/lib/sign-out-to";

export function AccountForm({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const tx = useUzText();
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isClosing, setIsClosing] = React.useState(false);

  async function handleClose(event: React.FormEvent) {
    event.preventDefault();
    setIsClosing(true);
    setError(null);
    try {
      const response = await fetch("/api/user/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        setError(
          response.status === 400
            ? tx("Parol noto‘g‘ri.", "Wrong password.")
            : tx("Bajarilmadi. Qayta urinib ko‘ring.", "Something went wrong. Try again.")
        );
        setIsClosing(false);
        return;
      }
      await signOutTo("/");
    } catch {
      setError(tx("Bajarilmadi. Qayta urinib ko‘ring.", "Something went wrong. Try again."));
      setIsClosing(false);
    }
  }

  return (
    <div className="space-y-8">
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <div className="bg-primary/10 text-primary rounded-full p-3">
            <Mail className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-medium">{tx("Email manzilingiz", "Your email")}</h3>
            <p className="font-medium break-all">{email}</p>
            <p className="text-foreground-secondary mt-1 text-sm">
              {tx(
                "Saytga shu email bilan kirasiz. Uni almashtirish uchun yordam xizmatiga yozing.",
                "You sign in with this email. To change it, write to support."
              )}
            </p>
          </div>
        </div>
      </Card>

      <Card className="border-error/20 bg-error/5 p-6">
        <div className="mb-6 flex items-start gap-4">
          <div className="bg-error/10 text-error rounded-full p-3">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-error text-lg font-medium">
              {tx("Hisobni yopish", "Close account")}
            </h3>
            <p className="text-foreground-secondary text-sm">
              {tx(
                "Hisob yopilsa, unga kira olmaysiz va qolgan obuna kunlari ham ishlamaydi. Avval kerakli hujjatlarni yuklab oling.",
                "After closing you cannot sign in, and the remaining days of your plan stop working. Download the documents you need first."
              )}
            </p>
          </div>
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">{tx("Hisobni yopish", "Close account")}</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <form onSubmit={handleClose} className="space-y-4">
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {tx("Hisobni rostdan yopasizmi?", "Close your account?")}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {tx(
                    "Barcha qurilmalardan chiqasiz. Yopilgan hisobni o‘zingiz qayta ocha olmaysiz.",
                    "You are signed out everywhere. You cannot reopen a closed account yourself."
                  )}
                </AlertDialogDescription>
              </AlertDialogHeader>
              {hasPassword && (
                <div className="space-y-2">
                  <Label htmlFor="close-password">
                    {tx("Tasdiqlash uchun parolingiz", "Your password, to confirm")}
                  </Label>
                  <Input
                    id="close-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              )}
              {error && (
                <p role="alert" className="text-error text-sm">
                  {error}
                </p>
              )}
              <AlertDialogFooter>
                <AlertDialogCancel type="button" disabled={isClosing}>
                  {tx("Bekor qilish", "Cancel")}
                </AlertDialogCancel>
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={isClosing || (hasPassword && !password)}
                >
                  {isClosing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {tx("Ha, yopish", "Yes, close it")}
                </Button>
              </AlertDialogFooter>
            </form>
          </AlertDialogContent>
        </AlertDialog>
      </Card>
    </div>
  );
}
