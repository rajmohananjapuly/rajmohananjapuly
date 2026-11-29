"use client";
import { useEffect, useState } from "react";
import { ImageOff, Search } from "lucide-react";
import { Dialog, Input, Tabs, Spinner } from "@/components/ui";
import { Uploader } from "./Uploader";
import { listMediaForPicker } from "@/lib/actions/media";
import { mediaUrl } from "@/lib/media";
import type { MediaAsset } from "@/types/database";

export function MediaThumb({ asset, className = "" }: { asset: MediaAsset | null | undefined; className?: string }) {
  if (!asset) return <div className={`flex items-center justify-center bg-ink-3 text-paper-3 ${className}`}><ImageOff className="h-5 w-5" /></div>;
  if (asset.type === "video") return <video src={mediaUrl(asset)} muted playsInline preload="metadata" className={`bg-black object-cover ${className}`} />;
  return <img src={mediaUrl(asset, { width: 480 })} alt={asset.alt_text ?? ""} className={`object-cover ${className}`} />;
}

/** Modal that lists the library (with search/filter) and allows uploading, returning the chosen asset(s). */
export function MediaPicker({ open, onClose, onPick, type = "all", multiple }: { open: boolean; onClose: () => void; onPick: (assets: MediaAsset[]) => void; type?: "image" | "video" | "all"; multiple?: boolean }) {
  const [tab, setTab] = useState<"library" | "upload">("library");
  const [q, setQ] = useState("");
  const [list, setList] = useState<MediaAsset[] | null>(null);
  const [selected, setSelected] = useState<Record<string, MediaAsset>>({});
  useEffect(() => {
    if (!open) return;
    let alive = true; setList(null);
    const t = setTimeout(() => listMediaForPicker({ q, type }).then((r) => { if (alive) setList(r.ok ? r.data : []); }), 200);
    return () => { alive = false; clearTimeout(t); };
  }, [open, q, type, tab]);
  const toggle = (a: MediaAsset) => {
    if (!multiple) { onPick([a]); onClose(); return; }
    setSelected((s) => { const n = { ...s }; if (n[a.id]) delete n[a.id]; else n[a.id] = a; return n; });
  };
  return (
    <Dialog open={open} onClose={onClose} title={multiple ? "Choose media" : "Choose a file"} wide>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs tabs={[{ id: "library", label: "Library" }, { id: "upload", label: "Upload new" }]} value={tab} onChange={(v) => setTab(v as "library" | "upload")} />
        {tab === "library" && <div className="relative w-full sm:w-72"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-paper-3" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by file name" className="pl-9" /></div>}
      </div>
      <div className="mt-4">
        {tab === "upload" ? (
          <Uploader compact onUploaded={(a) => { if (!multiple) { onPick([a]); onClose(); } else { setSelected((s) => ({ ...s, [a.id]: a })); setTab("library"); } }} />
        ) : list === null ? (
          <div className="flex justify-center py-16"><Spinner className="h-5 w-5" /></div>
        ) : list.length === 0 ? (
          <p className="py-16 text-center text-[14px] text-paper-3">No {type === "all" ? "files" : type + "s"} found. Upload one from the “Upload new” tab.</p>
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {list.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => toggle(a)} className={`group relative block aspect-square w-full overflow-hidden rounded-lg ring-2 transition ${selected[a.id] ? "ring-amber" : "ring-transparent hover:ring-line-2"}`}>
                  <MediaThumb asset={a} className="h-full w-full" />
                  <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1.5 py-1 text-left text-[10.5px] text-paper">{a.file_name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {multiple && (
        <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
          <span className="text-[13px] text-paper-3">{Object.keys(selected).length} selected</span>
          <button className="btn-primary" disabled={!Object.keys(selected).length} onClick={() => { onPick(Object.values(selected)); setSelected({}); onClose(); }}>Add selected</button>
        </div>
      )}
    </Dialog>
  );
}

/** A labelled single-asset slot used by editors (hero image, thumbnail, poster, video, share image). */
export function MediaSlot({ label, hint, value, onChange, type = "image" }: { label: string; hint?: string; value: MediaAsset | null; onChange: (a: MediaAsset | null) => void; type?: "image" | "video" }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card overflow-hidden">
      <div className="relative aspect-video bg-ink-3"><MediaThumb asset={value} className="h-full w-full" /></div>
      <div className="flex items-center justify-between gap-2 px-3.5 py-3">
        <div className="min-w-0"><p className="text-[13.5px] font-medium">{label}</p><p className="truncate text-[12px] text-paper-3">{value ? value.file_name : hint ?? "Not set"}</p></div>
        <div className="flex flex-none gap-1.5">
          <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(true)}>{value ? "Change" : "Choose"}</button>
          {value && <button type="button" className="btn-ghost btn-sm" onClick={() => onChange(null)}>Remove</button>}
        </div>
      </div>
      <MediaPicker open={open} onClose={() => setOpen(false)} type={type} onPick={(a) => onChange(a[0] ?? null)} />
    </div>
  );
}
