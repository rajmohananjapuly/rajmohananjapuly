"use client";

import { startTransition, useActionState, useState } from "react";
import { updateMyProfile, type ActionState } from "@/lib/actions";
import { CITIES } from "@/lib/constants";
import { resizeImage } from "@/lib/resize-image";
import { Avatar } from "@/components/Avatar";

type Props = { user: { name: string; city: string; phone: string | null; avatarUrl: string | null; email: string } };

export function ProfileForm({ user }: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateMyProfile, undefined);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const small = await resizeImage(f, 1000);
    setFile(small);
    setPreview(URL.createObjectURL(small));
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.delete("photo");
    if (file) fd.set("photo", file, file.name);
    startTransition(() => action(fd));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex items-center gap-4">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-20 w-20 rounded-full object-cover ring-2 ring-white" />
        ) : (
          <Avatar name={user.name} src={user.avatarUrl} size={80} />
        )}
        <div>
          <label className="btn-secondary cursor-pointer px-4 py-2">
            {user.avatarUrl || preview ? "Change photo" : "Add a photo"}
            <input type="file" name="photo" accept="image/*" className="sr-only" onChange={onPick} />
          </label>
          <p className="mt-1 text-xs text-muted">JPG, PNG or WebP. We resize it for you.</p>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="name">Name</label>
        <input id="name" name="name" className="input" defaultValue={user.name} required minLength={2} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="city">City</label>
          <select id="city" name="city" className="input" defaultValue={user.city}>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone</label>
          <input id="phone" name="phone" className="input" defaultValue={user.phone ?? ""} placeholder="+91" />
        </div>
      </div>
      <p className="text-xs text-muted">Signed in as {user.email}</p>
      {state?.error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{state.error}</p>}
      {state?.ok && !pending && <p className="rounded-xl border border-accent/30 bg-accent-soft p-3 text-sm">Saved.</p>}
      <button disabled={pending} className="btn-primary w-full">{pending ? "Saving…" : "Save changes"}</button>
    </form>
  );
}
