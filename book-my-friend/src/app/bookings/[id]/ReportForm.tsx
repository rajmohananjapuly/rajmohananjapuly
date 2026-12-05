"use client";

import { useActionState, useState } from "react";
import { fileReport, type ActionState } from "@/lib/actions";
import { REPORT_REASONS } from "@/lib/constants";

export function ReportForm({ bookingId, otherName }: { bookingId: string; otherName: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ActionState, FormData>(fileReport, undefined);

  if (state?.ok) {
    return <p className="rounded-xl border border-accent/30 bg-accent-soft p-3 text-sm">Thanks. Our safety team will review this within 24 hours.</p>;
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm font-semibold text-rose-700 underline">
        🚩 Report a problem with {otherName.split(" ")[0]}
      </button>
    );
  }
  return (
    <form action={action} className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4">
      <input type="hidden" name="bookingId" value={bookingId} />
      <h3 className="font-bold">Report a problem</h3>
      <p className="mt-1 text-xs text-muted">Reports are confidential. If you&apos;re in danger right now, call 112 first.</p>
      <div className="mt-3">
        <label className="label" htmlFor="reason">What happened?</label>
        <select id="reason" name="reason" className="input" required>
          {REPORT_REASONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      <div className="mt-3">
        <label className="label" htmlFor="details">Details</label>
        <textarea id="details" name="details" rows={3} className="input" required minLength={10} placeholder="Tell us what happened, when, and where." />
      </div>
      {state?.error && <p role="alert" className="mt-2 text-sm text-rose-700">{state.error}</p>}
      <div className="mt-3 flex gap-2">
        <button disabled={pending} className="btn-brand px-4 py-2 text-sm">{pending ? "Sending…" : "Send report"}</button>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost text-sm">Cancel</button>
      </div>
    </form>
  );
}
