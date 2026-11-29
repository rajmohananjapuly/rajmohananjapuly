"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog, Field, Input, Switch, Textarea, Spinner, useToast } from "@/components/ui";
import { MediaSlot } from "./MediaPicker";
import { deletePage, savePage } from "@/lib/actions/content";
import { slugify } from "@/lib/media";
import type { MediaAsset, Page } from "@/types/database";

export function PageEditor({ page }: { page: Page | null }) {
  const router = useRouter(); const toast = useToast();
  const [form, setForm] = useState({ title: page?.title ?? "", slug: page?.slug ?? "", excerpt: page?.excerpt ?? "", body: page?.body ?? "", hero: (page?.hero ?? null) as MediaAsset | null, links: page?.links ?? [], meta_title: page?.meta_title ?? "", meta_description: page?.meta_description ?? "", is_published: page?.is_published ?? true, show_in_nav: page?.show_in_nav ?? true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const save = () => start(async () => {
    const r = await savePage(page?.id ?? null, { ...form, hero_media_id: form.hero?.id ?? null, slug: form.slug || slugify(form.title) });
    if (!r.ok) { setErrors(r.fieldErrors ?? {}); toast({ kind: "error", text: r.error }); return; }
    toast({ kind: "ok", text: "Page saved" }); if (!page) router.push(`/admin/pages/${r.data.slug}`); else router.refresh();
  });
  return (
    <div className="pb-20">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><Link href="/admin/pages" className="rounded-full border border-line p-2 text-paper-2 hover:text-paper" aria-label="Back"><ArrowLeft className="h-4 w-4" /></Link><h1 className="display text-[26px] font-bold">{page ? page.title : "New page"}</h1></div>
        <div className="flex gap-2">{page && <a href={`/${page.slug}`} target="_blank" rel="noopener" className="btn-ghost btn-sm">View page</a>}<button className="btn-amber btn-sm" onClick={save} disabled={pending || !form.title.trim()}>{pending && <Spinner />}Save</button></div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="card space-y-4 p-5">
          <Field label="Title" error={errors.title}><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value, slug: page ? form.slug : slugify(e.target.value) })} /></Field>
          <Field label="Slug" error={errors.slug} hint="The page lives at /slug"><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></Field>
          <Field label="Intro line"><Input value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} /></Field>
          <Field label="Body" hint="Markdown: blank line for paragraphs, ## for headings, *italic*, **bold**, [link](https://…)."><Textarea rows={18} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
        </div>
        <div className="space-y-5">
          <MediaSlot label="Hero image" value={form.hero} onChange={(a) => setForm({ ...form, hero: a })} />
          <div className="card space-y-3 p-5">
            <Switch label="Published" description="Unpublished pages return 404." checked={form.is_published} onChange={(v) => setForm({ ...form, is_published: v })} />
            <Switch label="Show in navigation" checked={form.show_in_nav} onChange={(v) => setForm({ ...form, show_in_nav: v })} />
          </div>
          <div className="card p-5">
            <div className="mb-2 flex items-center justify-between"><h3 className="text-[15px] font-semibold">Links</h3><button className="btn-ghost btn-sm" onClick={() => setForm({ ...form, links: [...form.links, { label: "", url: "" }] })}><Plus className="h-4 w-4" />Add</button></div>
            <div className="space-y-2">{form.links.map((l, i) => (
              <div key={i} className="flex gap-2"><Input placeholder="Label" value={l.label} onChange={(e) => setForm({ ...form, links: form.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} className="w-32 py-1.5 text-[13px]" /><Input placeholder="https://… or mailto:" value={l.url} onChange={(e) => setForm({ ...form, links: form.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} className="py-1.5 text-[13px]" /><button className="rounded-md p-1 text-paper-3 hover:text-danger" onClick={() => setForm({ ...form, links: form.links.filter((_, j) => j !== i) })} aria-label="Remove"><Trash2 className="h-4 w-4" /></button></div>
            ))}{form.links.length === 0 && <p className="text-[12.5px] text-paper-3">No links.</p>}</div>
          </div>
          <div className="card space-y-3 p-5">
            <Field label="Meta title"><Input value={form.meta_title} onChange={(e) => setForm({ ...form, meta_title: e.target.value })} /></Field>
            <Field label="Meta description"><Textarea rows={3} value={form.meta_description} onChange={(e) => setForm({ ...form, meta_description: e.target.value })} /></Field>
          </div>
          {page && <button className="btn-danger btn-sm" onClick={() => setConfirm(true)}><Trash2 className="h-4 w-4" />Delete page</button>}
        </div>
      </div>
      {page && <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} busy={pending} title="Delete this page?" body={<>“{page.title}” will be removed permanently.</>} onConfirm={() => start(async () => { const r = await deletePage(page.id); if (r.ok) { toast({ kind: "ok", text: "Deleted" }); router.push("/admin/pages"); } else toast({ kind: "error", text: r.error }); })} />}
    </div>
  );
}
