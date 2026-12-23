/** The four-pointed star of the DocNova mark, on its own. */
export function NovaStar({ className }: { className?: string }) {
  return (
    <svg viewBox="-12 -12 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M0-12Q1.6-1.6 12 0 1.6 1.6 0 12-1.6 1.6-12 0-1.6-1.6 0-12" />
    </svg>
  );
}
