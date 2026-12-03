"use client";

import type { ReactNode } from "react";

/** Submit button that asks for confirmation first, for changes that are hard to undo by accident. */
export function ConfirmSubmit({ message, children }: { message: string; children: ReactNode }) {
  return (
    <button
      type="submit"
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
      className="rounded-lg bg-blue-500/20 px-3 py-2 text-xs font-medium text-cyan-200 hover:bg-blue-500/30"
    >
      {children}
    </button>
  );
}
