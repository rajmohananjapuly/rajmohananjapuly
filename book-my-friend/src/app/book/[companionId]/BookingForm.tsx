"use client";

import { useActionState, useMemo, useState } from "react";
import { createBooking, type ActionState } from "@/lib/actions";
import { quote } from "@/lib/pricing";
import { MODE_ICONS, MODE_LABELS, type Mode } from "@/lib/constants";
import { PriceBreakdown } from "@/components/PriceBreakdown";

type Props = {
  companionId: string;
  companionName: string;
  hourlyRate: number;
  minHours: number;
  maxHours: number;
  modes: Mode[];
  categories: { id: string; name: string; emoji: string }[];
  firstBooking: boolean;
};

function tomorrowISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function BookingForm(p: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createBooking, undefined);
  const [hours, setHours] = useState(Math.max(p.minHours, 1));
  const [mode, setMode] = useState<Mode>(p.modes[0]);
  const [promo, setPromo] = useState(p.firstBooking ? "FIRST100" : "");
  const q = useMemo(() => quote(p.hourlyRate, hours, promo), [p.hourlyRate, hours, promo]);
  const hourOptions = Array.from({ length: p.maxHours - p.minHours + 1 }, (_, i) => p.minHours + i);

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <input type="hidden" name="companionId" value={p.companionId} />

      <div className="space-y-6">
        {/* Category */}
        <fieldset className="card p-5">
          <legend className="sr-only">What do you need?</legend>
          <h2 className="font-semibold">What do you need {p.companionName.split(" ")[0]} for?</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {p.categories.map((c, i) => (
              <label key={c.id} className="cursor-pointer">
                <input type="radio" name="categoryId" value={c.id} defaultChecked={i === 0} className="peer sr-only" />
                <span className="chip peer-checked:chip-active peer-checked:border-brand peer-checked:bg-brand-soft peer-checked:text-brand-dark text-sm">
                  {c.emoji} {c.name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* Mode */}
        <fieldset className="card p-5">
          <h2 className="font-semibold">How would you like to connect?</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {p.modes.map((m) => (
              <label key={m} className="cursor-pointer">
                <input
                  type="radio"
                  name="mode"
                  value={m}
                  checked={mode === m}
                  onChange={() => setMode(m)}
                  className="peer sr-only"
                />
                <span className="flex flex-col items-center gap-1 rounded-xl border border-border p-3 text-center text-sm peer-checked:border-brand peer-checked:bg-brand-soft">
                  <span className="text-2xl">{MODE_ICONS[m]}</span>
                  {MODE_LABELS[m]}
                </span>
              </label>
            ))}
          </div>
          {mode === "IN_PERSON" && (
            <div className="mt-4">
              <label className="label" htmlFor="locationNote">Where would you like to meet? (public place)</label>
              <input id="locationNote" name="locationNote" className="input" placeholder="e.g. Kashi Art Café, Fort Kochi" required />
            </div>
          )}
        </fieldset>

        {/* When */}
        <fieldset className="card p-5">
          <h2 className="font-semibold">When?</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="date">Date</label>
              <input id="date" name="date" type="date" className="input" defaultValue={tomorrowISO()} min={new Date().toISOString().slice(0, 10)} required />
            </div>
            <div>
              <label className="label" htmlFor="time">Start time</label>
              <input id="time" name="time" type="time" className="input" defaultValue="18:00" step={900} required />
            </div>
            <div>
              <label className="label" htmlFor="hours">Duration</label>
              <select id="hours" name="hours" className="input" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
                {hourOptions.map((h) => (
                  <option key={h} value={h}>{h} hour{h > 1 ? "s" : ""}</option>
                ))}
              </select>
            </div>
          </div>
        </fieldset>

        {/* Notes */}
        <fieldset className="card p-5">
          <label className="label" htmlFor="notes">Anything {p.companionName.split(" ")[0]} should know? (optional)</label>
          <textarea id="notes" name="notes" rows={3} className="input" placeholder="What you'd like to do, topics you want to talk about, anything that helps them show up for you." />
        </fieldset>
      </div>

      {/* Summary */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card p-5">
          <h2 className="font-semibold">Price summary</h2>
          <div className="mt-3">
            <PriceBreakdown q={q} />
          </div>
          <div className="mt-3">
            <label className="label" htmlFor="promoCode">Offer code</label>
            <input
              id="promoCode"
              name="promoCode"
              value={promo}
              onChange={(e) => setPromo(e.target.value.toUpperCase())}
              className="input uppercase"
              placeholder="e.g. FIRST100"
            />
            {p.firstBooking && <p className="mt-1 text-xs text-monsoon">FIRST100 applied: ₹100 off your first booking.</p>}
          </div>
          {state?.error && (
            <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {state.error}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn-primary mt-4 w-full">
            {pending ? "Sending request…" : "Request booking"}
          </button>
          <p className="mt-3 text-xs text-muted">
            You won&apos;t be charged until {p.companionName.split(" ")[0]} confirms. By booking you agree to our platonic-only community rules.
          </p>
        </div>
      </aside>
    </form>
  );
}
