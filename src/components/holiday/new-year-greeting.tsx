"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLandingCopy } from "@/components/marketing/landing-i18n";
import { StarFir } from "./star-fir";
import { useHoliday } from "./use-holiday";

/** Wishes a person who has just signed up a happy New Year, once. */
export function NewYearGreeting() {
  const holiday = useHoliday();
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const copy = useLandingCopy().greeting;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!holiday || !userId) return;
    const key = `docnova:new-year-greeting:${userId}`;
    try {
      if (localStorage.getItem(key)) return;
    } catch {
      return; // Without storage it would come back on every page.
    }
    let cancelled = false;
    fetch("/api/greeting", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        localStorage.setItem(key, "1");
        if (data.greet) setOpen(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [holiday, userId]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="border-gilt/30 bg-surface max-w-[calc(100vw-2rem)] rounded-[1.75rem] p-7 text-center sm:max-w-md sm:rounded-[1.75rem] sm:p-9">
        <StarFir className="mx-auto h-36 sm:h-44" />
        <DialogTitle className="text-foreground text-center text-2xl leading-tight font-extrabold tracking-tight sm:text-3xl">
          {copy.title}
        </DialogTitle>
        <DialogDescription className="text-foreground-secondary text-center text-base">
          {copy.body}
        </DialogDescription>
        <Button onClick={() => setOpen(false)} className="mt-2 w-full rounded-xl">
          {copy.button}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
