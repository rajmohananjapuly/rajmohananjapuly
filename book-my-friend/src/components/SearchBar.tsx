export function SearchBar({ defaultValue = "", city }: { defaultValue?: string; city?: string }) {
  return (
    <form action="/companions" className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2">
      {city && <input type="hidden" name="city" value={city} />}
      <span aria-hidden className="text-muted">⌕</span>
      <input
        name="q"
        defaultValue={defaultValue}
        placeholder="Search 'chess', 'Malayalam', 'wedding plus-one'…"
        className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
        aria-label="Search people"
      />
    </form>
  );
}
