"use client";

import { useCallback, useEffect, useState } from "react";
import { NEW_YEAR_PROMO } from "@/lib/billing/plan-prices";

/**
 * Whether to show the New Year promo price to this visitor. Starts as "not applied" until the
 * server answers, and switches itself off if the page is still open when the promo ends.
 */
export function usePromo() {
  const [state, setState] = useState({ ready: false, applies: false });

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/promo", { cache: "no-store" });
      const data = res.ok ? await res.json() : null;
      setState({ ready: true, applies: Boolean(data?.active && data?.applies) });
    } catch {
      setState({ ready: true, applies: false });
    }
  }, []);

  useEffect(() => {
    const start = setTimeout(refresh, 0);
    return () => clearTimeout(start);
  }, [refresh]);

  useEffect(() => {
    if (!state.applies) return;
    const left = NEW_YEAR_PROMO.endsAt.getTime() - Date.now();
    // setTimeout overflows above ~24.8 days; a page is not left open that long.
    if (left > 2_000_000_000) return;
    const end = setTimeout(() => setState({ ready: true, applies: false }), Math.max(0, left));
    return () => clearTimeout(end);
  }, [state.applies]);

  return { ...state, refresh };
}
