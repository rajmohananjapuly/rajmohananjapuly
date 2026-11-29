"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, Plus, Trash2, Check, Cloud, CloudOff } from "lucide-react";
import { ConfirmDialog, Field, Input, Select, Switch, Tabs, Textarea, StatusPill, Spinner, useToast } from "@/components/ui";
import { SortableList } from "@/components/ui/Sortable";
import { MediaPicker, MediaSlot, MediaThumb } from "./MediaPicker";
import { deleteProject, saveCredits, saveLinks, saveProjectMedia, setProjectStatus, updateProject } from "@/lib/actions/projects";
import { parseVideoUrl, slugify } from "@/lib/media";
import type { ProjectInput } from "@/lib/validation";
import type { Category, MediaAsset, ProjectFull, ProjectStatus } from "@/types/database";

type Gallery = { id: string; media: MediaAsset; role: "gallery" | "bts"; caption: string };
type Credit = { id: string; role: string; name: string };
type LinkRow = { id: string; label: string; url: string; kind: "external" | "bts" | "press" | "watch" };

function toInput(p: ProjectFull): ProjectInput {
  return {
    title: p.title, slug: p.slug, category_id: p.category_id, year: p.year, short_description: p.short_description, full_description: p.full_description,
    client: p.client, production_company: p.production_company, role: p.role, collaborators: p.collaborators, status: p.status, is_featured: p.is_featured,
    show_on_homepage: p.show_on_homepage, display_order: p.display_order, display_size: p.display_size, vimeo_url: p.vimeo_url, youtube_url: p.youtube_url,
    hero_media_id: p.hero_media_id, thumbnail_media_id: p.thumbnail_media_id, poster_media_id: p.poster_media_id, video_media_id: p.video_media_id, og_media_id: p.og_media_id,
    meta_title: p.meta_title, meta_description: p.meta_description,
  };
}

export function ProjectEditor({ project, categories }: { project: ProjectFull; categories: Category[] }) {
  const router = useRouter(); const toast = useToast();
  const [tab, setTab] = useState("general");
  const [form, setForm] = useState<ProjectInput>(() => toInput(project));
  const [assets, setAssets] = useState({ hero: project.hero, thumbnail: project.thumbnail, poster: project.poster, video: project.video, og: project.og });
  const [gallery, setGallery] = useState<Gallery[]>(() => project.media.filter((m) => m.media && (m.role === "gallery" || m.role === "bts")).map((m) => ({ id: m.id, media: m.media!, role: m.role as "gallery" | "bts", caption: m.caption ?? "" })));
  const [credits, setCredits] = useState<Credit[]>(() => project.credits.map((c) => ({ id: c.id, role: c.role, name: c.name })));
  const [links, setLinks] = useState<LinkRow[]>(() => project.links.map((l) => ({ id: l.id, label: l.label, url: l.url, kind: l.kind })));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<ProjectStatus>(project.status);
  const [saveState, setSaveState] = useState<"saved" | "dirty" | "saving" | "error">("saved");
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [pickerFor, setPickerFor] = useState<"gallery" | "bts" | null>(null);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const relDirty = useRef({ credits: false, links: false, gallery: false });

  const set = <K extends keyof ProjectInput>(k: K, v: ProjectInput[K]) => { setForm((f) => ({ ...f, [k]: v })); setSaveState("dirty"); };

  // Persist everything. Explicit "Save" and autosave share this.
  const persist = useCallback(async (silent: boolean) => {
    setSaveState("saving");
    const res = await updateProject(project.id, form);
    if (!res.ok) { setErrors(res.fieldErrors ?? {}); setSaveState("error"); if (!silent || !res.fieldErrors) toast({ kind: "error", text: res.error }); return false; }
    setErrors({});
    const extra: string[] = [];
    if (relDirty.current.credits) { const r = await saveCredits(project.id, credits); if (!r.ok) extra.push(r.error); else relDirty.current.credits = false; }
    if (relDirty.current.links) { const r = await saveLinks(project.id, links); if (!r.ok) extra.push(r.error); else relDirty.current.links = false; }
    if (relDirty.current.gallery) { const r = await saveProjectMedia(project.id, gallery.map((g) => ({ media_id: g.media.id, role: g.role, caption: g.caption || null }))); if (!r.ok) extra.push(r.error); else relDirty.current.gallery = false; }
    if (extra.length) { setSaveState("error"); toast({ kind: "error", text: extra.join(" · ") }); return false; }
    setSaveState("saved"); setLastSaved(new Date());
    if (!silent) toast({ kind: "ok", text: "Saved" });
    return true;
  }, [project.id, form, credits, links, gallery, toast]);

  // Autosave 2s after the last change.
  useEffect(() => {
    if (saveState !== "dirty") return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { persist(true); }, 2000);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [saveState, form, credits, links, gallery, persist]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (saveState === "dirty" || saveState === "saving") { e.preventDefault(); } };
    window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn);
  }, [saveState]);

  const changeStatus = (s: ProjectStatus) => start(async () => {
    const okSave = await persist(true); if (!okSave) return;
    const r = await setProjectStatus(project.id, s);
    if (r.ok) { setStatus(s); setForm((f) => ({ ...f, status: s })); toast({ kind: "ok", text: r.message ?? "Updated" }); router.refresh(); } else toast({ kind: "error", text: r.error });
  });

  const vimeo = parseVideoUrl(form.vimeo_url), youtube = parseVideoUrl(form.youtube_url);
  const tabs = useMemo(() => [
    { id: "general", label: "General" }, { id: "media", label: "Media", badge: gallery.length || undefined }, { id: "credits", label: "Credits & links", badge: credits.length + links.length || undefined }, { id: "display", label: "Display" }, { id: "seo", label: "SEO" },
  ], [gallery.length, credits.length, links.length]);

  return (
    <div className="pb-24">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/projects" className="rounded-full border border-line p-2 text-paper-2 hover:text-paper" aria-label="Back to projects"><ArrowLeft className="h-4 w-4" /></Link>
          <div><h1 className="display text-[24px] font-bold leading-tight sm:text-[28px]">{form.title || "Untitled"}</h1><p className="text-[12.5px] text-paper-3">/{form.slug} · <StatusPill status={status} /></p></div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-[12.5px] text-paper-3">
            {saveState === "saving" ? <><Spinner className="h-3.5 w-3.5" />Saving…</> : saveState === "saved" ? <><Cloud className="h-3.5 w-3.5 text-ok" />{lastSaved ? `Saved ${lastSaved.toLocaleTimeString()}` : "All changes saved"}</> : saveState === "error" ? <><CloudOff className="h-3.5 w-3.5 text-danger" />Not saved</> : <><Cloud className="h-3.5 w-3.5" />Unsaved changes</>}
          </span>
          <Link href={`/admin/projects/${project.id}/preview`} target="_blank" className="btn-ghost btn-sm"><Eye className="h-4 w-4" />Preview</Link>
          <button className="btn-ghost btn-sm" onClick={() => persist(false)} disabled={saveState === "saving"}>Save</button>
          {status !== "published" ? <button className="btn-amber btn-sm" onClick={() => changeStatus("published")} disabled={pending}><Check className="h-4 w-4" />Publish</button> : <button className="btn-ghost btn-sm" onClick={() => changeStatus("draft")} disabled={pending}>Unpublish</button>}
        </div>
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      <div className="mt-5">
        {tab === "general" && (
          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <div className="card space-y-4 p-5">
              <Field label="Title" error={errors.title}><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="URL slug" error={errors.slug} hint="Changing this changes the project's web address."><div className="flex gap-2"><Input value={form.slug} onChange={(e) => set("slug", e.target.value)} /><button type="button" className="btn-ghost btn-sm flex-none" onClick={() => set("slug", slugify(form.title))}>From title</button></div></Field>
                <Field label="Year" error={errors.year}><Input type="number" min={1900} max={2100} value={form.year ?? ""} onChange={(e) => set("year", e.target.value ? Number(e.target.value) : null)} /></Field>
              </div>
              <Field label="Category"><Select value={form.category_id ?? ""} onChange={(e) => set("category_id", e.target.value || null)}><option value="">No category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
              <Field label="Short description" error={errors.short_description} hint={`${(form.short_description ?? "").length}/320 · Shown on cards and in search results.`}><Textarea rows={2} maxLength={320} value={form.short_description ?? ""} onChange={(e) => set("short_description", e.target.value)} /></Field>
              <Field label="Full description" hint="Markdown supported: blank line for paragraphs, ## for headings, *italic*, **bold**, [link](https://…)."><Textarea rows={10} value={form.full_description ?? ""} onChange={(e) => set("full_description", e.target.value)} /></Field>
            </div>
            <div className="card space-y-4 p-5">
              <Field label="Client"><Input value={form.client ?? ""} onChange={(e) => set("client", e.target.value)} /></Field>
              <Field label="Production company"><Input value={form.production_company ?? ""} onChange={(e) => set("production_company", e.target.value)} /></Field>
              <Field label="My role"><Input value={form.role ?? ""} onChange={(e) => set("role", e.target.value)} placeholder="e.g. Head of Post Production" /></Field>
              <Field label="Collaborators" hint="Free text, e.g. agencies or studios you worked with."><Textarea rows={3} value={form.collaborators ?? ""} onChange={(e) => set("collaborators", e.target.value)} /></Field>
            </div>
          </div>
        )}

        {tab === "media" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MediaSlot label="Hero image" hint="Large image at the top of the project page" value={assets.hero} onChange={(a) => { setAssets((s) => ({ ...s, hero: a })); set("hero_media_id", a?.id ?? null); }} />
              <MediaSlot label="Thumbnail" hint="Used on grids and the homepage" value={assets.thumbnail} onChange={(a) => { setAssets((s) => ({ ...s, thumbnail: a })); set("thumbnail_media_id", a?.id ?? null); }} />
              <MediaSlot label="Poster" hint="Portrait artwork, optional" value={assets.poster} onChange={(a) => { setAssets((s) => ({ ...s, poster: a })); set("poster_media_id", a?.id ?? null); }} />
              <MediaSlot label="Self-hosted video" hint="MP4 or WebM from the library" type="video" value={assets.video} onChange={(a) => { setAssets((s) => ({ ...s, video: a })); set("video_media_id", a?.id ?? null); }} />
            </div>
            <div className="card grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Vimeo URL" error={errors.vimeo_url} hint={vimeo ? `Embeds video ${vimeo.id}` : "e.g. https://vimeo.com/123456789"}><Input value={form.vimeo_url ?? ""} onChange={(e) => set("vimeo_url", e.target.value)} /></Field>
              <Field label="YouTube URL" error={errors.youtube_url} hint={youtube ? `Embeds video ${youtube.id}` : "e.g. https://www.youtube.com/watch?v=…"}><Input value={form.youtube_url ?? ""} onChange={(e) => set("youtube_url", e.target.value)} /></Field>
              <p className="text-[12.5px] text-paper-3 sm:col-span-2">Playback order on the public page: self-hosted video, then Vimeo, then YouTube. Use external embeds for long films to avoid large uploads.</p>
            </div>
            {(["gallery", "bts"] as const).map((role) => {
              const rows = gallery.filter((g) => g.role === role);
              return (
                <div key={role} className="card p-5">
                  <div className="mb-3 flex items-center justify-between"><div><h3 className="text-[15px] font-semibold">{role === "gallery" ? "Gallery images" : "Behind the scenes"}</h3><p className="text-[12.5px] text-paper-3">{role === "gallery" ? "Stills shown below the film. Drag to reorder." : "Images and videos from the set. Drag to reorder."}</p></div><button className="btn-ghost btn-sm" onClick={() => setPickerFor(role)}><Plus className="h-4 w-4" />Add</button></div>
                  {rows.length === 0 ? <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-paper-3">Nothing here yet.</p> : (
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      <SortableList grid items={rows} onReorder={(next) => { setGallery((g) => [...g.filter((x) => x.role !== role), ...next]); relDirty.current.gallery = true; setSaveState("dirty"); }} render={(g, handle) => (
                        <div className="flex gap-3 rounded-xl border border-line bg-ink-3 p-2">
                          <div className="aspect-video w-28 flex-none overflow-hidden rounded-md"><MediaThumb asset={g.media} className="h-full w-full" /></div>
                          <div className="min-w-0 flex-1"><Input value={g.caption} placeholder="Caption (optional)" onChange={(e) => { setGallery((l) => l.map((x) => (x.id === g.id ? { ...x, caption: e.target.value } : x))); relDirty.current.gallery = true; setSaveState("dirty"); }} className="py-1.5 text-[13px]" /><p className="mt-1 truncate text-[11.5px] text-paper-3">{g.media.file_name}</p></div>
                          <div className="flex flex-col items-center gap-1">{handle}<button className="rounded-md p-1 text-paper-3 hover:text-danger" onClick={() => { setGallery((l) => l.filter((x) => x.id !== g.id)); relDirty.current.gallery = true; setSaveState("dirty"); }} aria-label="Remove"><Trash2 className="h-4 w-4" /></button></div>
                        </div>
                      )} />
                    </div>
                  )}
                </div>
              );
            })}
            <MediaPicker open={pickerFor !== null} multiple onClose={() => setPickerFor(null)} onPick={(as) => { const role = pickerFor ?? "gallery"; setGallery((g) => [...g, ...as.filter((a) => !g.some((x) => x.media.id === a.id && x.role === role)).map((a) => ({ id: crypto.randomUUID(), media: a, role, caption: "" }))]); relDirty.current.gallery = true; setSaveState("dirty"); }} />
          </div>
        )}

        {tab === "credits" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="card p-5">
              <div className="mb-3 flex items-center justify-between"><div><h3 className="text-[15px] font-semibold">Credits</h3><p className="text-[12.5px] text-paper-3">Role and name, in the order they appear.</p></div><button className="btn-ghost btn-sm" onClick={() => { setCredits((c) => [...c, { id: crypto.randomUUID(), role: "", name: "" }]); relDirty.current.credits = true; setSaveState("dirty"); }}><Plus className="h-4 w-4" />Add credit</button></div>
              <div className="space-y-2">
                <SortableList items={credits} onReorder={(n) => { setCredits(n); relDirty.current.credits = true; setSaveState("dirty"); }} render={(c, handle) => (
                  <div className="flex items-center gap-2 rounded-xl border border-line bg-ink-3 p-2">{handle}
                    <Input placeholder="Role (e.g. Director)" value={c.role} onChange={(e) => { setCredits((l) => l.map((x) => (x.id === c.id ? { ...x, role: e.target.value } : x))); relDirty.current.credits = true; setSaveState("dirty"); }} className="py-1.5 text-[13.5px]" />
                    <Input placeholder="Name" value={c.name} onChange={(e) => { setCredits((l) => l.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x))); relDirty.current.credits = true; setSaveState("dirty"); }} className="py-1.5 text-[13.5px]" />
                    <button className="rounded-md p-1 text-paper-3 hover:text-danger" onClick={() => { setCredits((l) => l.filter((x) => x.id !== c.id)); relDirty.current.credits = true; setSaveState("dirty"); }} aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
                  </div>
                )} />
                {credits.length === 0 && <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-paper-3">No credits yet.</p>}
              </div>
            </div>
            <div className="card p-5">
              <div className="mb-3 flex items-center justify-between"><div><h3 className="text-[15px] font-semibold">External links</h3><p className="text-[12.5px] text-paper-3">Press, watch links, BTS videos.</p></div><button className="btn-ghost btn-sm" onClick={() => { setLinks((l) => [...l, { id: crypto.randomUUID(), label: "", url: "", kind: "external" }]); relDirty.current.links = true; setSaveState("dirty"); }}><Plus className="h-4 w-4" />Add link</button></div>
              <div className="space-y-2">
                <SortableList items={links} onReorder={(n) => { setLinks(n); relDirty.current.links = true; setSaveState("dirty"); }} render={(l, handle) => (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-ink-3 p-2">{handle}
                    <Input placeholder="Label" value={l.label} onChange={(e) => { setLinks((x) => x.map((y) => (y.id === l.id ? { ...y, label: e.target.value } : y))); relDirty.current.links = true; setSaveState("dirty"); }} className="w-36 py-1.5 text-[13.5px]" />
                    <Input placeholder="https://…" value={l.url} onChange={(e) => { setLinks((x) => x.map((y) => (y.id === l.id ? { ...y, url: e.target.value } : y))); relDirty.current.links = true; setSaveState("dirty"); }} className="min-w-[160px] flex-1 py-1.5 text-[13.5px]" />
                    <Select value={l.kind} onChange={(e) => { setLinks((x) => x.map((y) => (y.id === l.id ? { ...y, kind: e.target.value as LinkRow["kind"] } : y))); relDirty.current.links = true; setSaveState("dirty"); }} className="w-auto py-1.5 text-[13px]"><option value="external">External</option><option value="watch">Watch</option><option value="press">Press</option><option value="bts">Behind the scenes</option></Select>
                    <button className="rounded-md p-1 text-paper-3 hover:text-danger" onClick={() => { setLinks((x) => x.filter((y) => y.id !== l.id)); relDirty.current.links = true; setSaveState("dirty"); }} aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
                  </div>
                )} />
                {links.length === 0 && <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-paper-3">No links yet.</p>}
              </div>
            </div>
          </div>
        )}

        {tab === "display" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="card space-y-3 p-5">
              <Switch label="Featured project" description="Eligible for the homepage featured list." checked={form.is_featured} onChange={(v) => set("is_featured", v)} />
              <Switch label="Show on homepage" description="Allow this project to appear on the homepage at all." checked={form.show_on_homepage} onChange={(v) => set("show_on_homepage", v)} />
              <Field label="Display size" hint="How much space the card takes in grids."><Select value={form.display_size} onChange={(e) => set("display_size", e.target.value as ProjectInput["display_size"])}><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option><option value="wide">Wide (2 columns)</option><option value="tall">Tall (2 rows)</option></Select></Field>
              <Field label="Order" hint="Lower numbers appear first. You can also drag rows in the project list."><Input type="number" value={form.display_order} onChange={(e) => set("display_order", Number(e.target.value) || 0)} /></Field>
            </div>
            <div className="card space-y-3 p-5">
              <h3 className="text-[15px] font-semibold">Status</h3>
              <p className="text-[13.5px] text-paper-2">Drafts and archived projects are never visible to visitors, and their media stays private until published.</p>
              <div className="flex flex-wrap gap-2">
                {status !== "published" && <button className="btn-amber btn-sm" onClick={() => changeStatus("published")} disabled={pending}>Publish now</button>}
                {status !== "draft" && <button className="btn-ghost btn-sm" onClick={() => changeStatus("draft")} disabled={pending}>Move to drafts</button>}
                {status !== "archived" && <button className="btn-ghost btn-sm" onClick={() => changeStatus("archived")} disabled={pending}>Archive</button>}
              </div>
              <div className="border-t border-line pt-4"><button className="btn-danger btn-sm" onClick={() => setConfirmDel(true)}><Trash2 className="h-4 w-4" />Delete project</button></div>
            </div>
          </div>
        )}

        {tab === "seo" && (
          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <div className="card space-y-4 p-5">
              <Field label="Meta title" error={errors.meta_title} hint={`${(form.meta_title ?? "").length}/120 · Defaults to the project title.`}><Input maxLength={120} value={form.meta_title ?? ""} onChange={(e) => set("meta_title", e.target.value)} /></Field>
              <Field label="Meta description" error={errors.meta_description} hint={`${(form.meta_description ?? "").length}/320 · Defaults to the short description.`}><Textarea rows={3} maxLength={320} value={form.meta_description ?? ""} onChange={(e) => set("meta_description", e.target.value)} /></Field>
              <div className="rounded-xl border border-line bg-ink-3 p-4"><p className="text-[11px] uppercase tracking-wider text-paper-3">Search preview</p><p className="mt-1 text-[16px] text-[#8ab4f8]">{form.meta_title || form.title}</p><p className="text-[13px] text-paper-2">{form.meta_description || form.short_description || "No description yet."}</p></div>
            </div>
            <MediaSlot label="Social sharing image" hint="1200×630 recommended. Falls back to the hero image." value={assets.og} onChange={(a) => { setAssets((s) => ({ ...s, og: a })); set("og_media_id", a?.id ?? null); }} />
          </div>
        )}
      </div>

      <ConfirmDialog open={confirmDel} onClose={() => setConfirmDel(false)} busy={pending} title="Delete this project?" body="The project, its credits, links and gallery entries will be removed permanently. Media files stay in the library." onConfirm={() => start(async () => { const r = await deleteProject(project.id); if (r.ok) { toast({ kind: "ok", text: "Project deleted" }); router.push("/admin/projects"); } else toast({ kind: "error", text: r.error }); })} />
    </div>
  );
}
