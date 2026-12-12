"use client";

import { useId, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { setPendingGalleryImage } from "@/lib/pending-gallery-image";

/**
 * A "Rasm tashlash" button that opens the phone gallery right away, then goes to the
 * matching page (`href`, normally `...?mode=image`) where the photo is analysed.
 *
 * It is a <label> over a visually hidden file input rather than a script-driven click:
 * that is the form every mobile browser (iOS Safari, Android Chrome, Telegram's in-app
 * browser) reliably treats as a direct tap and answers with the gallery.
 */
export function GalleryImageLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const inputId = useId();

  return (
    <label
      htmlFor={inputId}
      role="button"
      tabIndex={0}
      className={`cursor-pointer ${className ?? ""}`}
      title="Telefon galereyasidan rasm tanlash"
      data-href={href}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          (document.getElementById(inputId) as HTMLInputElement | null)?.click();
        }
      }}
    >
      {children}
      <input
        id={inputId}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          // Cleared so picking the same photo again still fires a change.
          e.currentTarget.value = "";
          if (!file) return;
          setPendingGalleryImage(file);
          router.push(href);
        }}
      />
    </label>
  );
}
