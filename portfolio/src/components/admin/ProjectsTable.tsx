"use client";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Copy, Trash2, MoreHorizontal, Search, Star, Eye, Pencil } from "lucide-react";
import { ConfirmDialog, Input, Select, StatusPill, useToast, EmptyState } from "@/components/ui";
import { SortableList } from "@/components/ui/Sortable";
import { MediaThumb } from "./MediaPicker";
import { deleteProject, duplicateProject, reorderProjects, setProjectStatus, toggleProjectFlag } from "@/lib/actions/projects";
import type { Category, MediaAsset, Project } from "@/types/database";

type Row = Project & { category: Pick<Category, "id" | "name" | "slug"> | null; thumbnail: MediaAsset | null; hero: MediaAsset | null };

export function ProjectsTable({ rows, categories }: { rows: Row[]; categories: Category[] }) {
  const router = useRouter(); const path = usePathname(); const params = useSearchParams(); const toast = useToast();
  const [items, setItems] = useState(rows);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [del, setDel] = useState<Row | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => setItems(rows), [rows]);
  const setParam = (k: string, v: string) => { const p = new URLSearchParams(params.toString()); if (v) p.set(k, v); else p.delete(k); router.push(`${path}?${p.toString()}`); };
  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) => start(async () => { const r = await fn(); if (r.ok) { toast({ kind: "ok", text: r.message ?? "Done" }); router.refresh(); } else toast({ kind: "error", text: r.error ?? "Failed" }); });
  const canReorder = !params.get("q") && !params.get("status") && !params.get("category");
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form onSubmit={(e) => { e.preventDefault(); setParam("q", q); }} className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-paper-3" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search titles, press Enter" className="pl-9" /></form>
        <Select value={params.get("status") ?? "all"} onChange={(e) => setParam("status", e.target.value === "all" ? "" : e.target.value)} className="w-auto"><option value="all">All statuses</option><option value="published">Published</option><option value="draft">Drafts</option><option value="archived">Archived</option></Select>
        <Select value={params.get("category") ?? ""} onChange={(e) => setParam("category", e.target.value)} className="w-auto"><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
      </div>
      {items.length === 0 ? <EmptyState title="No projects match" body="Try another filter, or create a new project." action={<Link href="/admin/projects/new" className="btn-amber">Add new project</Link>} /> : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[32px_64px_1fr_140px_110px_110px_40px] items-center gap-3 border-b border-line px-4 py-2.5 text-[11.5px] font-semibold uppercase tracking-wider text-paper-3 md:grid"><span /><span /><span>Project</span><span>Category</span><span>Status</span><span>Updated</span><span /></div>
          <SortableList items={items} onReorder={(next) => { setItems(next); if (canReorder) run(() => reorderProjects(next.map((i) => i.id))); }} render={(p, handle) => (
            <div className="grid grid-cols-[32px_64px_1fr_40px] items-center gap-3 border-b border-line px-4 py-3 last:border-0 hover:bg-ink-3/40 md:grid-cols-[32px_64px_1fr_140px_110px_110px_40px]">
              <span title={canReorder ? "Drag to reorder" : "Clear filters to reorder"} className={canReorder ? "" : "opacity-30"}>{handle}</span>
              <Link href={`/admin/projects/${p.id}`} className="block aspect-video w-16 overflow-hidden rounded-md"><MediaThumb asset={p.thumbnail ?? p.hero} className="h-full w-full" /></Link>
              <span className="min-w-0">
                <Link href={`/admin/projects/${p.id}`} className="block truncate text-[14.5px] font-medium hover:text-amber">{p.title}{p.is_featured && <Star className="ml-1.5 inline h-3.5 w-3.5 fill-amber text-amber" />}</Link>
                <span className="block truncate text-[12.5px] text-paper-3">/{p.slug}{p.year ? ` · ${p.year}` : ""}<span className="md:hidden"> · {p.category?.name ?? "No category"} · {p.status}</span></span>
              </span>
              <span className="hidden truncate text-[13px] text-paper-2 md:block">{p.category?.name ?? <span className="text-paper-3">None</span>}</span>
              <span className="hidden md:block"><StatusPill status={p.status} /></span>
              <span className="hidden text-[12.5px] text-paper-3 md:block">{new Date(p.updated_at).toLocaleDateString()}</span>
              <span className="relative">
                <button className="rounded-md p-1.5 text-paper-3 hover:bg-ink-4 hover:text-paper" onClick={() => setMenu(menu === p.id ? null : p.id)} aria-label="Actions"><MoreHorizontal className="h-4 w-4" /></button>
                {menu === p.id && (
                  <div className="absolute right-0 top-9 z-20 w-52 overflow-hidden rounded-xl border border-line bg-ink-2 py-1 text-[13.5px] shadow-2xl" onMouseLeave={() => setMenu(null)}>
                    <Link href={`/admin/projects/${p.id}`} className="flex items-center gap-2 px-3 py-2 hover:bg-ink-3"><Pencil className="h-4 w-4" />Edit</Link>
                    <Link href={`/admin/projects/${p.id}/preview`} target="_blank" className="flex items-center gap-2 px-3 py-2 hover:bg-ink-3"><Eye className="h-4 w-4" />Preview</Link>
                    {p.status !== "published" ? <button className="flex w-full items-center gap-2 px-3 py-2 hover:bg-ink-3" onClick={() => run(() => setProjectStatus(p.id, "published"))}>Publish</button> : <button className="flex w-full items-center gap-2 px-3 py-2 hover:bg-ink-3" onClick={() => run(() => setProjectStatus(p.id, "draft"))}>Unpublish</button>}
                    <button className="flex w-full items-center gap-2 px-3 py-2 hover:bg-ink-3" onClick={() => run(() => toggleProjectFlag(p.id, "is_featured", !p.is_featured))}><Star className="h-4 w-4" />{p.is_featured ? "Unfeature" : "Feature"}</button>
                    <button className="flex w-full items-center gap-2 px-3 py-2 hover:bg-ink-3" onClick={() => run(() => duplicateProject(p.id))}><Copy className="h-4 w-4" />Duplicate</button>
                    {p.status !== "archived" && <button className="flex w-full items-center gap-2 px-3 py-2 hover:bg-ink-3" onClick={() => run(() => setProjectStatus(p.id, "archived"))}>Archive</button>}
                    <button className="flex w-full items-center gap-2 px-3 py-2 text-danger hover:bg-ink-3" onClick={() => { setMenu(null); setDel(p); }}><Trash2 className="h-4 w-4" />Delete</button>
                  </div>
                )}
              </span>
            </div>
          )} />
        </div>
      )}
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} busy={pending} title="Delete this project?" body={<>“{del?.title}” and its credits, links and gallery entries will be removed permanently. Media files stay in the library.</>} onConfirm={() => del && run(async () => { const r = await deleteProject(del.id); setDel(null); return r; })} />
    </>
  );
}
