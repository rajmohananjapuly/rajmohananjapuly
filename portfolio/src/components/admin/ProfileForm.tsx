"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Field, Input, Textarea, Spinner, useToast } from "@/components/ui";
import { changePassword, saveProfile } from "@/lib/actions/content";
import type { Profile } from "@/types/database";

export function ProfileForm({ profile, email }: { profile: Profile | null; email: string }) {
  const router = useRouter(); const toast = useToast();
  const [form, setForm] = useState({ display_name: profile?.display_name ?? "", bio: profile?.bio ?? "", avatar_url: profile?.avatar_url ?? "" });
  const [pw, setPw] = useState({ a: "", b: "" });
  const [pending, start] = useTransition();
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="card space-y-4 p-5">
        <h3 className="text-[15px] font-semibold">Profile</h3>
        <Field label="Email"><Input value={email} readOnly /></Field>
        <Field label="Display name"><Input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} /></Field>
        <Field label="Bio" hint="Shown on the About page if you reference it there."><Textarea rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></Field>
        <Field label="Avatar URL" hint="Paste a media library URL."><Input value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} /></Field>
        <button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await saveProfile(form); if (r.ok) { toast({ kind: "ok", text: "Profile saved" }); router.refresh(); } else toast({ kind: "error", text: r.error }); })}>{pending && <Spinner />}Save profile</button>
      </div>
      <div className="card space-y-4 p-5">
        <h3 className="text-[15px] font-semibold">Change password</h3>
        <Field label="New password" hint="At least 10 characters."><Input type="password" autoComplete="new-password" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} /></Field>
        <Field label="Repeat new password"><Input type="password" autoComplete="new-password" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} /></Field>
        <button className="btn-ghost" disabled={pending || !pw.a || pw.a !== pw.b} onClick={() => start(async () => { const r = await changePassword(pw.a); if (r.ok) { toast({ kind: "ok", text: "Password updated" }); setPw({ a: "", b: "" }); } else toast({ kind: "error", text: r.error }); })}>{pending && <Spinner />}Update password</button>
        <p className="text-[12.5px] text-paper-3">Role: <strong className="text-paper">{profile?.role ?? "viewer"}</strong>. Roles are changed with the promote-admin script, never from this screen.</p>
      </div>
    </div>
  );
}
