"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Field, Input, Textarea, Spinner, useToast } from "@/components/ui";
import { MediaSlot } from "./MediaPicker";
import { saveSiteSettings } from "@/lib/actions/content";
import type { MediaAsset, SiteSettings } from "@/types/database";

const SOCIAL = ["linkedin", "imdb", "instagram", "vimeo", "youtube", "x", "github"];

export function SettingsForm({ settings, og }: { settings: SiteSettings | null; og: MediaAsset | null }) {
  const router = useRouter(); const toast = useToast();
  const [form, setForm] = useState({ site_title: settings?.site_title ?? "Rajmohan Anjapuly", tagline: settings?.tagline ?? "", contact_email: settings?.contact_email ?? "", phone: settings?.phone ?? "", location: settings?.location ?? "", social: { ...Object.fromEntries(SOCIAL.map((k) => [k, ""])), ...(settings?.social ?? {}) } as Record<string, string>, default_meta_title: settings?.default_meta_title ?? "", default_meta_description: settings?.default_meta_description ?? "", footer_text: settings?.footer_text ?? "", analytics_id: settings?.analytics_id ?? "", og: og as MediaAsset | null });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const save = () => start(async () => {
    const social = Object.fromEntries(Object.entries(form.social).filter(([, v]) => v.trim()));
    const r = await saveSiteSettings({ ...form, social, default_og_media_id: form.og?.id ?? null, og: undefined });
    if (!r.ok) { setErrors(r.fieldErrors ?? {}); toast({ kind: "error", text: r.error }); return; }
    toast({ kind: "ok", text: "Settings saved" }); router.refresh();
  });
  return (
    <div className="grid gap-5 pb-20 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-5">
        <div className="card space-y-4 p-5">
          <h3 className="text-[15px] font-semibold">Identity</h3>
          <Field label="Site title" error={errors.site_title}><Input value={form.site_title} onChange={(e) => setForm({ ...form, site_title: e.target.value })} /></Field>
          <Field label="Tagline"><Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} /></Field>
          <Field label="Footer text"><Input value={form.footer_text} onChange={(e) => setForm({ ...form, footer_text: e.target.value })} /></Field>
        </div>
        <div className="card space-y-4 p-5">
          <h3 className="text-[15px] font-semibold">Contact</h3>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Email" error={errors.contact_email}><Input type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} /></Field><Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field></div>
          <Field label="Location"><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
        </div>
        <div className="card space-y-3 p-5">
          <h3 className="text-[15px] font-semibold">Social links</h3>
          {SOCIAL.map((k) => <Field key={k} label={k === "x" ? "X / Twitter" : k.charAt(0).toUpperCase() + k.slice(1)}><Input placeholder="https://…" value={form.social[k] ?? ""} onChange={(e) => setForm({ ...form, social: { ...form.social, [k]: e.target.value } })} /></Field>)}
        </div>
      </div>
      <div className="space-y-5">
        <div className="card space-y-4 p-5">
          <h3 className="text-[15px] font-semibold">SEO defaults</h3>
          <Field label="Default meta title"><Input value={form.default_meta_title} onChange={(e) => setForm({ ...form, default_meta_title: e.target.value })} /></Field>
          <Field label="Default meta description"><Textarea rows={3} value={form.default_meta_description} onChange={(e) => setForm({ ...form, default_meta_description: e.target.value })} /></Field>
          <Field label="Analytics ID" hint="e.g. a Plausible domain or GA4 measurement ID. Left empty, nothing loads."><Input value={form.analytics_id} onChange={(e) => setForm({ ...form, analytics_id: e.target.value })} /></Field>
        </div>
        <MediaSlot label="Default share image" hint="Used when a page has no image of its own" value={form.og} onChange={(a) => setForm({ ...form, og: a })} />
        <button className="btn-amber w-full" onClick={save} disabled={pending}>{pending && <Spinner />}Save settings</button>
      </div>
    </div>
  );
}
