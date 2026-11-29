"use client";

import { useActionState } from "react";
import { signup, type ActionState } from "@/lib/actions";
import { CITIES } from "@/lib/constants";

export function SignupForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(signup, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="name">Full name</label>
        <input id="name" name="name" className="input" required minLength={2} />
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="phone">Phone (optional)</label>
          <input id="phone" name="phone" className="input" placeholder="+91" />
        </div>
        <div>
          <label className="label" htmlFor="city">City</label>
          <select id="city" name="city" className="input" defaultValue="Kochi">
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      {state?.error && <p role="alert" className="text-sm text-rose-700">{state.error}</p>}
      <button disabled={pending} className="btn-primary w-full">{pending ? "Creating…" : "Create account"}</button>
    </form>
  );
}
