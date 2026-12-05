"use client";

import { useActionState } from "react";
import { updateCompanionProfile, type ActionState } from "@/lib/actions";
import { CITIES, MODES, MODE_ICONS, MODE_LABELS } from "@/lib/constants";

type Props = {
  categories: { id: string; name: string; emoji: string }[];
  profile: {
    headline: string; bio: string; hourlyRate: number; city: string; languages: string; interests: string;
    modes: string[]; categoryIds: string[]; minHours: number; maxHours: number; isActive: boolean; payoutUpi: string;
  };
};

export function CompanionEditForm({ categories, profile: p }: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateCompanionProfile, undefined);

  return (
    <form action={action} className="space-y-5">
      <label className="flex items-center justify-between rounded-2xl border border-border p-3">
        <span>
          <span className="block font-semibold">Accepting bookings</span>
          <span className="text-xs text-muted">Turn off to pause your profile without deleting it.</span>
        </span>
        <input type="checkbox" name="isActive" defaultChecked={p.isActive} className="h-5 w-5 accent-brand" />
      </label>
      <div>
        <label className="label" htmlFor="headline">Headline</label>
        <input id="headline" name="headline" className="input" defaultValue={p.headline} required minLength={10} maxLength={80} />
      </div>
      <div>
        <label className="label" htmlFor="bio">About you</label>
        <textarea id="bio" name="bio" rows={4} className="input" defaultValue={p.bio} required minLength={40} />
      </div>
      <fieldset>
        <legend className="label">I can be someone&apos;s…</legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <label key={c.id} className="cursor-pointer">
              <input type="checkbox" name="categoryIds" value={c.id} defaultChecked={p.categoryIds.includes(c.id)} className="peer sr-only" />
              <span className="chip text-sm peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white">{c.emoji} {c.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">Ways I can connect</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MODES.map((m) => (
            <label key={m} className="cursor-pointer">
              <input type="checkbox" name="modes" value={m} defaultChecked={p.modes.includes(m)} className="peer sr-only" />
              <span className="flex flex-col items-center gap-1 rounded-xl border border-border p-3 text-center text-xs peer-checked:border-ink peer-checked:bg-brand-soft">
                <span className="text-xl">{MODE_ICONS[m]}</span>
                {MODE_LABELS[m]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="hourlyRate">Hourly rate (₹)</label>
          <input id="hourlyRate" name="hourlyRate" type="number" min={99} max={5000} defaultValue={p.hourlyRate} className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="minHours">Min hours</label>
          <input id="minHours" name="minHours" type="number" min={1} max={12} defaultValue={p.minHours} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="maxHours">Max hours</label>
          <input id="maxHours" name="maxHours" type="number" min={1} max={12} defaultValue={p.maxHours} className="input" />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="ccity">City</label>
          <select id="ccity" name="city" className="input" defaultValue={p.city}>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="languages">Languages</label>
          <input id="languages" name="languages" className="input" defaultValue={p.languages} required />
        </div>
        <div>
          <label className="label" htmlFor="interests">Interests</label>
          <input id="interests" name="interests" className="input" defaultValue={p.interests} required />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="payoutUpi">UPI ID for payouts</label>
        <input id="payoutUpi" name="payoutUpi" className="input" defaultValue={p.payoutUpi} placeholder="name@upi" />
        <p className="mt-1 text-xs text-muted">Weekly payouts go here once payments are live.</p>
      </div>
      {state?.error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{state.error}</p>}
      {state?.ok && !pending && <p className="rounded-xl border border-accent/30 bg-accent-soft p-3 text-sm">Saved.</p>}
      <button disabled={pending} className="btn-primary w-full">{pending ? "Saving…" : "Save companion profile"}</button>
    </form>
  );
}
