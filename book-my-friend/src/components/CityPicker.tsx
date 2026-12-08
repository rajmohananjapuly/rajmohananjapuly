"use client";

import { useTransition } from "react";
import { setCity } from "@/lib/actions";
import { CITIES } from "@/lib/constants";

export function CityPicker({ city, compact = false }: { city: string; compact?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <label className={`relative inline-flex items-center gap-1 rounded-full border border-border bg-card font-semibold ${compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-sm"}`}>
      <span aria-hidden>📍</span>
      <select
        aria-label="Choose your city"
        value={city}
        disabled={pending}
        onChange={(e) => start(() => setCity(e.target.value))}
        className="cursor-pointer appearance-none bg-transparent pr-4 outline-none"
      >
        {CITIES.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      <span aria-hidden className="pointer-events-none absolute right-2 text-[10px] text-muted">▼</span>
    </label>
  );
}
