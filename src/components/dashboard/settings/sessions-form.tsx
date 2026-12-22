"use client";

import * as React from "react";
import { Loader2, MonitorSmartphone } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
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
import { useToast } from "@/hooks/use-toast";
import { useUzText } from "@/hooks/use-uz-text";
import { signOutTo } from "@/lib/sign-out-to";

export function SessionsForm() {
  const { toast } = useToast();
  const tx = useUzText();
  const [isEnding, setIsEnding] = React.useState(false);

  async function handleLogoutAll() {
    setIsEnding(true);
    try {
      const response = await fetch("/api/user/logout-all", { method: "POST" });
      if (!response.ok) throw new Error();
      await signOutTo("/login");
    } catch {
      toast({
        title: tx("Xatolik", "Error"),
        description: tx("Bajarilmadi. Qayta urinib ko‘ring.", "Something went wrong. Try again."),
        variant: "destructive",
      });
      setIsEnding(false);
    }
  }

  return (
    <Card className="p-6">
      <div className="mb-6 flex items-start gap-4">
        <div className="bg-primary/10 text-primary rounded-full p-3">
          <MonitorSmartphone className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-lg font-medium">
            {tx("Barcha qurilmalardan chiqish", "Sign out everywhere")}
          </h3>
          <p className="text-foreground-secondary text-sm">
            {tx(
              "Telefon yoki kompyuteringiz boshqa odamda qolgan bo‘lsa, shu tugmani bosing. Hisobingiz hamma joyda, shu qurilmada ham yopiladi. Keyin qaytadan kirasiz.",
              "Use this if someone else has your phone or computer. Your account is signed out everywhere, on this device too. Then you sign in again."
            )}
          </p>
        </div>
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="outline"
            className="text-error border-error/50 hover:bg-error/10"
            disabled={isEnding}
          >
            {isEnding && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {tx("Hamma joydan chiqish", "Sign out everywhere")}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {tx("Hamma joydan chiqasizmi?", "Sign out everywhere?")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {tx(
                "Boshqa qurilmalarda hisob 5 daqiqagacha yopiladi. Hujjatlaringiz o‘chmaydi.",
                "Other devices are signed out within 5 minutes. Your documents stay."
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tx("Bekor qilish", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleLogoutAll} className="bg-error hover:bg-error/90">
              {tx("Ha, chiqish", "Yes, sign out")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
