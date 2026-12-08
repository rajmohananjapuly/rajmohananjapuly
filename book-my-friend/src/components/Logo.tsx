/** Two circles, one shared hour: the overlap is the time spent together. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <circle cx="15" cy="20" r="12" fill="var(--brand)" />
      <circle cx="25" cy="20" r="12" fill="var(--violet)" />
      <path d="M20 9.6A12 12 0 0 1 20 30.4A12 12 0 0 1 20 9.6Z" fill="var(--lime)" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`display text-xl leading-none ${className}`}>
      book<span className="text-brand">my</span>friend
    </span>
  );
}
