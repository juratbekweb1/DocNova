"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLandingCopy } from "@/components/marketing/landing-i18n";
import { StarFir } from "./star-fir";

export function NewYearDialog() {
  const copy = useLandingCopy().greeting;
  const [open, setOpen] = useState(true);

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
