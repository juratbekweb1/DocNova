"use client";

import { useEffect, useRef, useState } from "react";
import { formatUzs } from "@/lib/utils";

/** Runs from the previous price to the new one. Screen readers get only the real price. */
export function CountingPrice({
  value,
  from = value,
  currency,
}: {
  value: number;
  from?: number;
  currency: string;
}) {
  const [shown, setShown] = useState(from);
  const last = useRef(from);

  useEffect(() => {
    const start = last.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let begin: number | undefined;
    let request = 0;
    const step = (time: number) => {
      begin ??= time;
      const k = still || start === value ? 1 : Math.min(1, (time - begin) / 1000);
      const eased = 1 - (1 - k) ** 3;
      last.current = k === 1 ? value : Math.round((start + (value - start) * eased) / 100) * 100;
      setShown(last.current);
      if (k < 1) request = requestAnimationFrame(step);
    };
    request = requestAnimationFrame(step);
    return () => cancelAnimationFrame(request);
  }, [value]);

  return (
    <>
      <span className="sr-only">
        {formatUzs(value)} {currency}
      </span>
      <span aria-hidden="true" className="tabular-nums">
        {formatUzs(shown)} {currency}
      </span>
    </>
  );
}
