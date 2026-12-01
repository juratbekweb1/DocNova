import * as React from "react";

import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "border-border bg-surface ring-offset-background placeholder:text-foreground-muted hover:border-border-hover focus-visible:border-primary/60 focus-visible:ring-ring/25 flex min-h-[80px] w-full rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed shadow-xs transition-[border-color,box-shadow] duration-200 focus-visible:ring-4 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export { Textarea };
