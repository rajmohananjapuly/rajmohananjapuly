"use client";

import { useActionState, useState } from "react";
import { submitReview, type ActionState } from "@/lib/actions";

export function ReviewForm({ bookingId, companionName }: { bookingId: string; companionName: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(submitReview, undefined);
  const [rating, setRating] = useState(5);

  if (state?.ok) {
    return <p className="rounded-xl border border-accent/30 bg-accent-soft p-4 text-sm">Thanks! Your review helps others find great company.</p>;
  }

  return (
    <form action={action} className="rounded-xl border border-border p-4">
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="rating" value={rating} />
      <h2 className="font-semibold">How was your time with {companionName.split(" ")[0]}?</h2>
      <div className="mt-2 flex gap-1 text-2xl">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => setRating(n)}
            className={n <= rating ? "text-amber-500" : "text-gray-300"}
          >
            ★
          </button>
        ))}
      </div>
      <textarea name="comment" rows={3} className="input mt-3" placeholder="What stood out?" required minLength={3} />
      {state?.error && <p role="alert" className="mt-2 text-sm text-rose-700">{state.error}</p>}
      <button disabled={pending} className="btn-primary mt-3">{pending ? "Posting…" : "Post review"}</button>
    </form>
  );
}
