"use client";
import { useCallback, useRef, useState } from "react";
import * as tus from "tus-js-client";
import { Upload, X, RotateCcw, CheckCircle2, AlertCircle } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { env } from "@/lib/env";
import { prepareUpload, registerMedia } from "@/lib/actions/media";
import { ALLOWED_MIME, formatBytes, maxBytesFor, mediaTypeFor } from "@/lib/media";
import type { MediaAsset } from "@/types/database";

type Item = { id: string; file: File; progress: number; status: "queued" | "uploading" | "done" | "error"; error?: string; upload?: tus.Upload; asset?: MediaAsset };

async function probeDimensions(file: File): Promise<{ width?: number; height?: number; duration?: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const done = (v: { width?: number; height?: number; duration?: number }) => { URL.revokeObjectURL(url); resolve(v); };
    if (file.type.startsWith("image/")) { const img = new Image(); img.onload = () => done({ width: img.naturalWidth, height: img.naturalHeight }); img.onerror = () => done({}); img.src = url; }
    else if (file.type.startsWith("video/")) { const v = document.createElement("video"); v.preload = "metadata"; v.onloadedmetadata = () => done({ width: v.videoWidth, height: v.videoHeight, duration: v.duration }); v.onerror = () => done({}); v.src = url; }
    else done({});
  });
}

/**
 * Drag-and-drop uploader using Supabase's resumable (TUS) endpoint: 6 MB chunks, automatic retries,
 * per-file progress, and a database record created after each successful upload.
 */
export function Uploader({ onUploaded, compact }: { onUploaded?: (asset: MediaAsset) => void; compact?: boolean }) {
  const [items, setItems] = useState<Item[]>([]);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const update = (id: string, patch: Partial<Item>) => setItems((l) => l.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const startOne = useCallback(async (item: Item) => {
    const { file } = item;
    if (!ALLOWED_MIME.includes(file.type)) return update(item.id, { status: "error", error: "File type not allowed" });
    if (file.size > maxBytesFor(file.type)) return update(item.id, { status: "error", error: `Larger than the ${formatBytes(maxBytesFor(file.type))} limit` });
    const prep = await prepareUpload({ file_name: file.name, mime_type: file.type, size_bytes: file.size });
    if (!prep.ok) return update(item.id, { status: "error", error: prep.error });
    const { data: { session } } = await supabaseBrowser().auth.getSession();
    if (!session) return update(item.id, { status: "error", error: "Your session expired. Sign in again." });
    const path = prep.data.path;
    const upload = new tus.Upload(file, {
      endpoint: `${env.supabaseUrl}/storage/v1/upload/resumable`,
      retryDelays: [0, 1000, 3000, 5000, 10000],
      headers: { authorization: `Bearer ${session.access_token}`, "x-upsert": "false" },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      chunkSize: 6 * 1024 * 1024,
      metadata: { bucketName: "media", objectName: path, contentType: file.type, cacheControl: "3600" },
      onError: (err) => update(item.id, { status: "error", error: err.message.replace(/^tus: /, "").slice(0, 200) }),
      onProgress: (sent, total) => update(item.id, { progress: Math.round((sent / total) * 100) }),
      onSuccess: async () => {
        const dims = await probeDimensions(file);
        const res = await registerMedia({ path, file_name: file.name, mime_type: file.type, size_bytes: file.size, width: dims.width ?? null, height: dims.height ?? null, duration_seconds: dims.duration ?? null });
        if (!res.ok) return update(item.id, { status: "error", error: res.error });
        update(item.id, { status: "done", progress: 100, asset: res.data });
        onUploaded?.(res.data);
      },
    });
    update(item.id, { status: "uploading", upload, error: undefined });
    const prev = await upload.findPreviousUploads();
    if (prev.length) upload.resumeFromPreviousUpload(prev[0]);
    upload.start();
  }, [onUploaded]);

  const addFiles = useCallback((files: FileList | File[]) => {
    const list = Array.from(files).map((file) => ({ id: crypto.randomUUID(), file, progress: 0, status: "queued" as const }));
    setItems((l) => [...list, ...l]);
    list.forEach((i) => startOne(i));
  }, [startOne]);

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputRef.current?.click(); }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed text-center transition ${drag ? "border-amber bg-amber/5" : "border-line-2 bg-ink-3/40 hover:bg-ink-3/70"} ${compact ? "px-4 py-6" : "px-6 py-12"}`}
      >
        <Upload className="h-6 w-6 text-paper-3" />
        <p className="mt-3 text-[14.5px] font-medium">Drop files here or click to choose</p>
        <p className="mt-1 text-[12.5px] text-paper-3">Images up to 25 MB · Videos up to 5 GB (MP4, WebM, MOV) · Uploads resume if the connection drops</p>
        <input ref={inputRef} type="file" multiple accept={ALLOWED_MIME.join(",")} className="hidden" onChange={(e) => { if (e.target.files?.length) addFiles(e.target.files); e.target.value = ""; }} />
      </div>
      {items.length > 0 && (
        <ul className="mt-3 space-y-2">
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-3 rounded-xl border border-line bg-ink-3 px-3 py-2.5 text-[13px]">
              <span className="w-14 flex-none text-[11px] uppercase text-paper-3">{mediaTypeFor(i.file.type)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{i.file.name}</span>
                <span className="block text-[12px] text-paper-3">{formatBytes(i.file.size)}{i.status === "uploading" && ` · ${i.progress}%`}{i.error && <span className="text-danger"> · {i.error}</span>}</span>
                {i.status === "uploading" && <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-ink-4"><span className="block h-full bg-amber transition-[width]" style={{ width: `${i.progress}%` }} /></span>}
              </span>
              {i.status === "done" && <CheckCircle2 className="h-4 w-4 text-ok" />}
              {i.status === "error" && <><AlertCircle className="h-4 w-4 text-danger" /><button className="btn-ghost btn-sm" onClick={() => startOne(i)} title="Retry"><RotateCcw className="h-3.5 w-3.5" />Retry</button></>}
              {i.status === "uploading" && <button className="rounded-md p-1 text-paper-3 hover:text-paper" title="Cancel" onClick={() => { i.upload?.abort(true); update(i.id, { status: "error", error: "Cancelled" }); }}><X className="h-4 w-4" /></button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
