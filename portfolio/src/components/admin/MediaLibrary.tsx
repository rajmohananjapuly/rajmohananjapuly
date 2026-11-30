"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Copy, Trash2, Search, Film, Image as ImageIcon } from "lucide-react";
import { ConfirmDialog, Dialog, Field, Input, Tabs, Textarea, useToast, Spinner, EmptyState } from "@/components/ui";
import { Uploader } from "./Uploader";
import { MediaThumb } from "./MediaPicker";
import { deleteMedia, mediaUsage, updateMediaMeta } from "@/lib/actions/media";
import { formatBytes, mediaUrl } from "@/lib/media";
import type { MediaAsset } from "@/types/database";

export function MediaLibrary({ initial }: { initial: MediaAsset[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [type, setType] = useState<"all" | "image" | "video">("all");
  const [active, setActive] = useState<MediaAsset | null>(null);
  const [showUpload, setShowUpload] = useState(params.get("upload") === "1");
  useEffect(() => setItems(initial), [initial]);

  const filtered = useMemo(() => items.filter((m) => (type === "all" || m.type === type) && (!q || m.file_name.toLowerCase().includes(q.toLowerCase()) || (m.alt_text ?? "").toLowerCase().includes(q.toLowerCase()))), [items, q, type]);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs tabs={[{ id: "all", label: "All" }, { id: "image", label: "Images" }, { id: "video", label: "Videos" }]} value={type} onChange={(v) => setType(v as typeof type)} />
        <div className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-paper-3" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files and alt text" className="pl-9" /></div>
        <button className="btn-amber btn-sm" onClick={() => setShowUpload((s) => !s)}>{showUpload ? "Hide uploader" : "Upload"}</button>
      </div>
      {showUpload && <div className="mb-6"><Uploader onUploaded={(a) => { setItems((l) => [a, ...l]); toast({ kind: "ok", text: `${a.file_name} uploaded` }); router.refresh(); }} /></div>}
      {filtered.length === 0 ? <EmptyState title="No media yet" body="Upload images and videos here, then reuse them across projects, categories and pages." action={<button className="btn-amber" onClick={() => setShowUpload(true)}>Upload files</button>} /> : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {filtered.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => setActive(m)} className="card group block w-full overflow-hidden text-left transition hover:border-line-2">
                <div className="relative aspect-square"><MediaThumb asset={m} className="h-full w-full" /><span className="absolute left-2 top-2 rounded-md bg-black/60 p-1 text-paper">{m.type === "video" ? <Film className="h-3.5 w-3.5" /> : <ImageIcon className="h-3.5 w-3.5" />}</span></div>
                <div className="px-3 py-2.5"><p className="truncate text-[13px] font-medium">{m.file_name}</p><p className="text-[11.5px] text-paper-3">{formatBytes(m.size_bytes)}{m.width ? ` · ${m.width}×${m.height}` : ""}</p></div>
              </button>
            </li>
          ))}
        </ul>
      )}
      {active && <MediaDetail asset={active} onClose={() => setActive(null)} onChange={(a) => { setItems((l) => l.map((x) => (x.id === a.id ? a : x))); setActive(a); }} onDeleted={(id) => { setItems((l) => l.filter((x) => x.id !== id)); setActive(null); router.refresh(); }} />}
    </>
  );
}

function MediaDetail({ asset, onClose, onChange, onDeleted }: { asset: MediaAsset; onClose: () => void; onChange: (a: MediaAsset) => void; onDeleted: (id: string) => void }) {
  const toast = useToast();
  const [form, setForm] = useState({ file_name: asset.file_name, alt_text: asset.alt_text ?? "", description: asset.description ?? "" });
  const [usage, setUsage] = useState<{ kind: string; label: string }[] | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  useEffect(() => { setForm({ file_name: asset.file_name, alt_text: asset.alt_text ?? "", description: asset.description ?? "" }); mediaUsage(asset.id).then((r) => setUsage(r.ok ? r.data : [])); }, [asset]);
  const url = mediaUrl(asset);
  const copy = async () => { try { await navigator.clipboard.writeText(url); toast({ kind: "ok", text: "URL copied" }); } catch { toast({ kind: "error", text: "Could not copy. Select the URL and copy it manually." }); } };
  const save = () => start(async () => { const r = await updateMediaMeta(asset.id, form); if (r.ok) { onChange(r.data); toast({ kind: "ok", text: "Saved" }); } else toast({ kind: "error", text: r.error }); });
  const del = () => start(async () => { const r = await deleteMedia(asset.id); if (r.ok) { toast({ kind: "ok", text: "Deleted" }); onDeleted(asset.id); } else { toast({ kind: "error", text: r.error }); setConfirm(false); } });
  return (
    <Dialog open onClose={onClose} title={asset.file_name} wide>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="overflow-hidden rounded-xl bg-black">
          {asset.type === "video" ? <video src={url} controls playsInline className="max-h-[60vh] w-full" /> : <img src={url} alt={asset.alt_text ?? ""} className="max-h-[60vh] w-full object-contain" />}
        </div>
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-2 text-[12.5px] text-paper-3">
            <div><dt>Type</dt><dd className="text-paper">{asset.mime_type}</dd></div><div><dt>Size</dt><dd className="text-paper">{formatBytes(asset.size_bytes)}</dd></div>
            {asset.width && <div><dt>Dimensions</dt><dd className="text-paper">{asset.width}×{asset.height}</dd></div>}
            {asset.duration_seconds != null && <div><dt>Duration</dt><dd className="text-paper">{Math.round(asset.duration_seconds)}s</dd></div>}
            <div className="col-span-2"><dt>Uploaded</dt><dd className="text-paper">{new Date(asset.created_at).toLocaleString()}</dd></div>
          </dl>
          <Field label="File name"><Input value={form.file_name} onChange={(e) => setForm({ ...form, file_name: e.target.value })} /></Field>
          <Field label="Alt text" hint="Describes the image for screen readers and search engines."><Input value={form.alt_text} onChange={(e) => setForm({ ...form, alt_text: e.target.value })} /></Field>
          <Field label="Description"><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="Public URL"><div className="flex gap-2"><Input readOnly value={url} onFocus={(e) => e.target.select()} /><button className="btn-ghost btn-sm flex-none" onClick={copy}><Copy className="h-4 w-4" />Copy</button></div></Field>
          <div className="rounded-xl border border-line bg-ink-3 p-3 text-[13px]">
            <p className="font-medium">Used in</p>
            {usage === null ? <Spinner className="mt-2 h-4 w-4" /> : usage.length === 0 ? <p className="mt-1 text-paper-3">Not used anywhere. Safe to delete.</p> : <ul className="mt-1 list-disc pl-5 text-paper-2">{usage.map((u, i) => <li key={i}>{u.kind}: {u.label}</li>)}</ul>}
          </div>
          <div className="flex justify-between gap-2 pt-1">
            <button className="btn-danger btn-sm" onClick={() => setConfirm(true)} disabled={pending || !!usage?.length} title={usage?.length ? "Remove it from the items above first" : undefined}><Trash2 className="h-4 w-4" />Delete</button>
            <button className="btn-primary btn-sm" onClick={save} disabled={pending}>{pending && <Spinner />}Save</button>
          </div>
        </div>
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={del} busy={pending} title="Delete this file permanently?" body={<>“{asset.file_name}” will be removed from storage. This cannot be undone.</>} />
    </Dialog>
  );
}
