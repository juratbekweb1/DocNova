"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";
import { useHoliday } from "./use-holiday";

const NewYearDialog = dynamic(() => import("./new-year-dialog").then((m) => m.NewYearDialog), {
  ssr: false,
});

/** Wishes a person who has just signed up a happy New Year, once. */
export function NewYearGreeting() {
  const holiday = useHoliday();
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const [greet, setGreet] = useState(false);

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
        if (data.greet) setGreet(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [holiday, userId]);

  return greet ? <NewYearDialog /> : null;
}
