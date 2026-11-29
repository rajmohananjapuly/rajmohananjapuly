"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Check } from "lucide-react";
import { Dialog, Field, Input, Textarea, Spinner, useToast, StatusPill } from "@/components/ui";
import { SortableList } from "@/components/ui/Sortable";
import { MediaSlot, MediaThumb } from "./MediaPicker";
import { publishHomepage, saveHomepageDraft } from "@/lib/actions/content";
import type { Category, HomepageSettings, MediaAsset, Project } from "@/types/database";

type Row = Project & { thumbnail: MediaAsset | null; hero: MediaAsset | null; category: Pick<Category, "id" | "name" | "slug"> | null };

export function HomepageEditor({ draft, published, projects, categories }: { draft: HomepageSettings | null; published: HomepageSettings | null; projects: Row[]; categories: Category[] }) {
  const router = useRouter(); const toast = useToast();
  const src = draft ?? published;
  const [form, setForm] = useState({ opening_text: src?.opening_text ?? "", intro_title: src?.intro_title ?? "", intro_body: src?.intro_body ?? "", hero_vimeo_url: src?.hero_vimeo_url ?? "", hero: (src?.hero ?? null) as MediaAsset | null });
  const byId = new Map(projects.map((p) => [p.id, p]));
  const [featured, setFeatured] = useState<Row[]>(() => (src?.featured_project_ids ?? []).map((id) => byId.get(id)).filter(Boolean) as Row[]);
  const [cats, setCats] = useState<string[]>(() => (src?.featured_category_ids?.length ? src.featured_category_ids : categories.map((c) => c.id)));
  const [picker, setPicker] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const isDirtyVsPublished = JSON.stringify({ a: draft?.updated_at }) !== JSON.stringify({ a: published?.published_at }) || dirty;
  const payload = () => ({ opening_text: form.opening_text, intro_title: form.intro_title, intro_body: form.intro_body, hero_vimeo_url: form.hero_vimeo_url, hero_media_id: form.hero?.id ?? null, featured_project_ids: featured.map((p) => p.id), featured_category_ids: cats });
  const saveDraft = () => start(async () => { const r = await saveHomepageDraft(payload()); if (r.ok) { setDirty(false); toast({ kind: "ok", text: "Draft saved. Preview it at /?preview=1" }); router.refresh(); } else toast({ kind: "error", text: r.error }); });
  const publish = () => start(async () => { const d = await saveHomepageDraft(payload()); if (!d.ok) return toast({ kind: "error", text: d.error }); const r = await publishHomepage(); if (r.ok) { setDirty(false); toast({ kind: "ok", text: "Homepage published" }); router.refresh(); } else toast({ kind: "error", text: r.error }); });
  const mark = () => setDirty(true);
  return (
    <div className="pb-20">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-paper-3">{published?.published_at ? `Last published ${new Date(published.published_at).toLocaleString()}` : "Never published"}{isDirtyVsPublished && <span className="ml-2 text-amber">· unpublished changes</span>}</p>
        <div className="flex gap-2"><a href="/?preview=1" target="_blank" rel="noopener" className="btn-ghost btn-sm">Preview draft</a><button className="btn-ghost btn-sm" onClick={saveDraft} disabled={pending}>Save draft</button><button className="btn-amber btn-sm" onClick={publish} disabled={pending}>{pending ? <Spinner /> : <Check className="h-4 w-4" />}Publish</button></div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-5">
          <div className="card space-y-4 p-5">
            <h3 className="text-[15px] font-semibold">Opening</h3>
            <Field label="Intro title" hint="Usually your name."><Input value={form.intro_title} onChange={(e) => { setForm({ ...form, intro_title: e.target.value }); mark(); }} /></Field>
            <Field label="Opening text" hint="The large line under your name."><Input value={form.opening_text} onChange={(e) => { setForm({ ...form, opening_text: e.target.value }); mark(); }} /></Field>
            <Field label="Introduction"><Textarea rows={4} value={form.intro_body} onChange={(e) => { setForm({ ...form, intro_body: e.target.value }); mark(); }} /></Field>
          </div>
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between"><div><h3 className="text-[15px] font-semibold">Featured projects</h3><p className="text-[12.5px] text-paper-3">Shown in this order on the homepage. Only published projects appear to visitors.</p></div><button className="btn-ghost btn-sm" onClick={() => setPicker(true)}><Plus className="h-4 w-4" />Add</button></div>
            {featured.length === 0 ? <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-paper-3">No featured projects. Visitors will see the latest published projects marked as featured.</p> : (
              <SortableList items={featured} onReorder={(n) => { setFeatured(n); mark(); }} render={(p, handle) => (
                <div className="mb-2 flex items-center gap-3 rounded-xl border border-line bg-ink-3 p-2">{handle}<div className="aspect-video w-16 overflow-hidden rounded-md"><MediaThumb asset={p.thumbnail ?? p.hero} className="h-full w-full" /></div><div className="min-w-0 flex-1"><p className="truncate text-[14px] font-medium">{p.title}</p><p className="text-[12px] text-paper-3">{p.category?.name ?? "No category"}</p></div><StatusPill status={p.status} /><button className="rounded-md p-1 text-paper-3 hover:text-danger" onClick={() => { setFeatured((f) => f.filter((x) => x.id !== p.id)); mark(); }} aria-label="Remove"><Trash2 className="h-4 w-4" /></button></div>
              )} />
            )}
          </div>
        </div>
        <div className="space-y-5">
          <MediaSlot label="Hero media" hint="Image or short loop behind the opening" value={form.hero} onChange={(a) => { setForm({ ...form, hero: a }); mark(); }} />
          <div className="card p-5"><Field label="Hero video URL" hint="Optional Vimeo/YouTube link shown as the opening film."><Input value={form.hero_vimeo_url} onChange={(e) => { setForm({ ...form, hero_vimeo_url: e.target.value }); mark(); }} /></Field></div>
          <div className="card p-5">
            <h3 className="mb-2 text-[15px] font-semibold">Featured categories</h3>
            <p className="mb-3 text-[12.5px] text-paper-3">Tick the categories to show on the homepage.</p>
            <div className="space-y-1.5">{categories.map((c) => (
              <label key={c.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-ink-3"><input type="checkbox" checked={cats.includes(c.id)} onChange={(e) => { setCats((l) => (e.target.checked ? [...l, c.id] : l.filter((x) => x !== c.id))); mark(); }} className="h-4 w-4 accent-amber" /><span className="text-[14px]">{c.name}</span>{!c.is_visible && <span className="text-[11px] text-paper-3">(hidden)</span>}</label>
            ))}</div>
          </div>
        </div>
      </div>
      <Dialog open={picker} onClose={() => setPicker(false)} title="Add featured projects" wide>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{projects.filter((p) => !featured.some((f) => f.id === p.id)).map((p) => (
          <li key={p.id}><button className="flex w-full items-center gap-3 rounded-xl border border-line bg-ink-3 p-2 text-left hover:border-line-2" onClick={() => { setFeatured((f) => [...f, p]); mark(); }}><div className="aspect-video w-20 flex-none overflow-hidden rounded-md"><MediaThumb asset={p.thumbnail ?? p.hero} className="h-full w-full" /></div><div className="min-w-0"><p className="truncate text-[14px] font-medium">{p.title}</p><p className="text-[12px] text-paper-3">{p.status} · {p.category?.name ?? "No category"}</p></div></button></li>
        ))}</ul>
      </Dialog>
    </div>
  );
}
