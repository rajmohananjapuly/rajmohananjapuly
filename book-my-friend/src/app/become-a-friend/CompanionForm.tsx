"use client";

import { useActionState } from "react";
import { createCompanionProfile, type ActionState } from "@/lib/actions";
import { CITIES, MODES, MODE_ICONS, MODE_LABELS } from "@/lib/constants";

type Props = { categories: { id: string; name: string; emoji: string }[]; defaultCity: string; loggedIn: boolean };

export function CompanionForm({ categories, defaultCity, loggedIn }: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createCompanionProfile, undefined);

  return (
    <form action={action} className="space-y-5">
      <div>
        <label className="label" htmlFor="headline">Headline</label>
        <input id="headline" name="headline" className="input" placeholder="e.g. Chai, long walks and honest conversations" required minLength={10} maxLength={80} />
      </div>
      <div>
        <label className="label" htmlFor="bio">About you</label>
        <textarea id="bio" name="bio" rows={4} className="input" placeholder="Who are you, what do you enjoy, and what kind of company are you great at?" required minLength={40} />
      </div>

      <fieldset>
        <legend className="label">I can be someone&apos;s…</legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <label key={c.id} className="cursor-pointer">
              <input type="checkbox" name="categoryIds" value={c.id} className="peer sr-only" />
              <span className="chip text-sm peer-checked:border-brand peer-checked:bg-brand-soft peer-checked:text-brand-dark">{c.emoji} {c.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Ways I can connect</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MODES.map((m) => (
            <label key={m} className="cursor-pointer">
              <input type="checkbox" name="modes" value={m} className="peer sr-only" defaultChecked={m !== "IN_PERSON"} />
              <span className="flex flex-col items-center gap-1 rounded-xl border border-border p-3 text-center text-xs peer-checked:border-brand peer-checked:bg-brand-soft">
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
          <input id="hourlyRate" name="hourlyRate" type="number" min={99} max={5000} step={1} defaultValue={399} className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="minHours">Min hours</label>
          <input id="minHours" name="minHours" type="number" min={1} max={12} defaultValue={1} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="maxHours">Max hours</label>
          <input id="maxHours" name="maxHours" type="number" min={1} max={12} defaultValue={6} className="input" />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="city">City</label>
          <select id="city" name="city" className="input" defaultValue={defaultCity}>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="languages">Languages</label>
          <input id="languages" name="languages" className="input" placeholder="English, Malayalam" required />
        </div>
        <div>
          <label className="label" htmlFor="interests">Interests</label>
          <input id="interests" name="interests" className="input" placeholder="books, football, cooking" required />
        </div>
      </div>

      {state?.error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{state.error}</p>}
      <button disabled={pending || !loggedIn} className="btn-primary w-full">
        {!loggedIn ? "Log in to continue" : pending ? "Creating profile…" : "Publish my profile"}
      </button>
      <p className="text-xs text-muted">By publishing you agree to the community rules: platonic companionship only, public meeting places, and respect at all times.</p>
    </form>
  );
}
