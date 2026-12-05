"use client";

import { startTransition, useActionState, useState } from "react";
import { submitVerification, type ActionState } from "@/lib/actions";
import { resizeImage } from "@/lib/resize-image";

export function VerificationForm({ status }: { status: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(submitVerification, undefined);
  const [file, setFile] = useState<File | null>(null);

  if (status === "VERIFIED") return <p className="text-sm font-semibold text-accent">✔ You&apos;re verified. Thank you!</p>;
  if (status === "PENDING" && !state?.error) return <p className="text-sm text-muted">Your document is under review. This usually takes under 24 hours.</p>;

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) setFile(await resizeImage(f, 1600, 0.9));
  }
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData();
    if (file) fd.set("document", file, file.name);
    startTransition(() => action(fd));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {status === "REJECTED" && <p className="text-sm text-rose-700">Your last document was rejected. Please upload a clearer photo.</p>}
      <input type="file" accept="image/*" onChange={onPick} className="input" required />
      {state?.error && <p role="alert" className="text-sm text-rose-700">{state.error}</p>}
      <button disabled={pending || !file} className="btn-secondary">{pending ? "Uploading…" : "Submit for verification"}</button>
    </form>
  );
}
