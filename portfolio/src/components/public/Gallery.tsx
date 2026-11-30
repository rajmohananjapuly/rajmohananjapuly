"use client";
import { useEffect, useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { mediaUrl } from "@/lib/media";
import type { ProjectMedia } from "@/types/database";

export function Gallery({ items, title }: { items: ProjectMedia[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const list = items.filter((i) => i.media);
  useEffect(() => {
    if (open === null) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); if (e.key === "ArrowRight") setOpen((o) => (o === null ? o : (o + 1) % list.length)); if (e.key === "ArrowLeft") setOpen((o) => (o === null ? o : (o - 1 + list.length) % list.length)); };
    window.addEventListener("keydown", h); document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [open, list.length]);
  if (!list.length) return null;
  return (
    <>
      <div className="mt-4 columns-1 gap-4 sm:columns-2 lg:columns-3">
        {list.map((m, i) => (
          <button key={m.id} onClick={() => setOpen(i)} className="rv group mb-4 block w-full overflow-hidden rounded-xl bg-ink-2" style={{ transitionDelay: `${(i % 6) * 50}ms` }}>
            {m.media!.type === "video" ? <video src={mediaUrl(m.media!)} muted playsInline preload="metadata" className="w-full" /> : <img src={mediaUrl(m.media!, { width: 1000 })} alt={m.media!.alt_text ?? m.caption ?? ""} loading="lazy" className="w-full transition duration-[1.2s] ease-out-expo group-hover:scale-[1.03]" />}
            {m.caption && <span className="block px-3 py-2 text-left text-[12.5px] text-paper-3">{m.caption}</span>}
          </button>
        ))}
      </div>
      {open !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4" onClick={() => setOpen(null)} role="dialog" aria-label={`${title} gallery`}>
          <button className="absolute right-4 top-4 rounded-full bg-ink-3 p-2" onClick={() => setOpen(null)} aria-label="Close"><X className="h-5 w-5" /></button>
          {list.length > 1 && <><button className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-ink-3 p-2" onClick={(e) => { e.stopPropagation(); setOpen((o) => ((o ?? 0) - 1 + list.length) % list.length); }} aria-label="Previous"><ChevronLeft className="h-5 w-5" /></button><button className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-ink-3 p-2" onClick={(e) => { e.stopPropagation(); setOpen((o) => ((o ?? 0) + 1) % list.length); }} aria-label="Next"><ChevronRight className="h-5 w-5" /></button></>}
          <figure className="max-h-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
            {list[open].media!.type === "video" ? <video src={mediaUrl(list[open].media!)} controls autoPlay playsInline className="max-h-[85vh] w-auto" /> : <img src={mediaUrl(list[open].media!)} alt={list[open].media!.alt_text ?? ""} className="max-h-[85vh] w-auto object-contain" />}
            {list[open].caption && <figcaption className="mt-3 text-center text-[13.5px] text-paper-2">{list[open].caption}</figcaption>}
          </figure>
        </div>
      )}
    </>
  );
}
