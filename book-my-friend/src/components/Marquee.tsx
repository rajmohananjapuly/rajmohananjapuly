export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items];
  return (
    <div className="overflow-hidden border-y border-border bg-paper py-2.5" aria-hidden>
      <div className="marquee-track flex w-max gap-10 whitespace-nowrap text-[13px] font-semibold tracking-wide text-ink/80">
        {row.map((t, i) => (
          <span key={i} className="flex items-center gap-3">
            <span className="text-marigold">✦</span>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
