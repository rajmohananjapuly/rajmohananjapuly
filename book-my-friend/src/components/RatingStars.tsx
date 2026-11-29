export function RatingStars({ value, count, size = "sm" }: { value: number; count?: number; size?: "sm" | "md" }) {
  const text = size === "sm" ? "text-xs" : "text-sm";
  if (!count) {
    return <span className={`${text} text-muted`}>New</span>;
  }
  return (
    <span className={`inline-flex items-center gap-1 ${text}`}>
      <span className="text-amber-500">★</span>
      <span className="font-semibold">{value.toFixed(1)}</span>
      <span className="text-muted">({count})</span>
    </span>
  );
}
