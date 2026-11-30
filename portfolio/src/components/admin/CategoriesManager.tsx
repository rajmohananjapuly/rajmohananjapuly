"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Pencil, EyeOff } from "lucide-react";
import { ConfirmDialog, Dialog, Field, Input, Switch, Textarea, Spinner, useToast } from "@/components/ui";
import { SortableList } from "@/components/ui/Sortable";
import { MediaSlot, MediaThumb } from "./MediaPicker";
import { deleteCategory, reorderCategories, saveCategory } from "@/lib/actions/content";
import { slugify } from "@/lib/media";
import type { Category, MediaAsset } from "@/types/database";

const blank = { name: "", slug: "", description: "", is_visible: true, cover: null as MediaAsset | null };

export function CategoriesManager({ initial }: { initial: Category[] }) {
  const router = useRouter(); const toast = useToast();
  const [items, setItems] = useState(initial);
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [del, setDel] = useState<Category | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => setItems(initial), [initial]);
  const open = (c: Category | "new") => { setEditing(c); setErrors({}); setForm(c === "new" ? blank : { name: c.name, slug: c.slug, description: c.description ?? "", is_visible: c.is_visible, cover: c.cover ?? null }); };
  const save = () => start(async () => {
    const r = await saveCategory(editing === "new" ? null : (editing as Category).id, { name: form.name, slug: form.slug || slugify(form.name), description: form.description, is_visible: form.is_visible, cover_media_id: form.cover?.id ?? null });
    if (!r.ok) { setErrors(r.fieldErrors ?? {}); toast({ kind: "error", text: r.error }); return; }
    toast({ kind: "ok", text: r.message ?? "Saved" }); setEditing(null); router.refresh();
  });
  return (
    <>
      <div className="mb-4 flex justify-end"><button className="btn-amber btn-sm" onClick={() => open("new")}><Plus className="h-4 w-4" />New category</button></div>
      <div className="card overflow-hidden">
        <SortableList items={items} onReorder={(n) => { setItems(n); start(async () => { const r = await reorderCategories(n.map((i) => i.id)); if (!r.ok) toast({ kind: "error", text: r.error }); }); }} render={(c, handle) => (
          <div className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0">
            {handle}
            <div className="aspect-video w-16 flex-none overflow-hidden rounded-md"><MediaThumb asset={c.cover ?? null} className="h-full w-full" /></div>
            <div className="min-w-0 flex-1"><p className="truncate text-[14.5px] font-medium">{c.name}{!c.is_visible && <EyeOff className="ml-2 inline h-3.5 w-3.5 text-paper-3" />}</p><p className="truncate text-[12.5px] text-paper-3">/work/{c.slug}{c.description ? ` · ${c.description}` : ""}</p></div>
            <button className="btn-ghost btn-sm" onClick={() => open(c)}><Pencil className="h-4 w-4" />Edit</button>
            <button className="rounded-md p-1.5 text-paper-3 hover:text-danger" onClick={() => setDel(c)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
          </div>
        )} />
      </div>
      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "New category" : "Edit category"}>
        <div className="space-y-4">
          <Field label="Name" error={errors.name}><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: editing === "new" ? slugify(e.target.value) : form.slug })} /></Field>
          <Field label="Slug" error={errors.slug} hint="Used in the category's web address."><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></Field>
          <Field label="Description"><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <MediaSlot label="Cover image" value={form.cover} onChange={(a) => setForm({ ...form, cover: a })} />
          <Switch label="Visible on the website" checked={form.is_visible} onChange={(v) => setForm({ ...form, is_visible: v })} />
          <div className="flex justify-end gap-2"><button className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button><button className="btn-primary" onClick={save} disabled={pending || !form.name.trim()}>{pending && <Spinner />}Save</button></div>
        </div>
      </Dialog>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} busy={pending} title="Delete this category?" body={<>“{del?.name}” will be removed. Projects in it must be moved first.</>} onConfirm={() => del && start(async () => { const r = await deleteCategory(del.id); if (r.ok) { toast({ kind: "ok", text: "Deleted" }); setDel(null); router.refresh(); } else toast({ kind: "error", text: r.error }); })} />
    </>
  );
}
