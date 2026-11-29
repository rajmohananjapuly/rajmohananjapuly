"use client";
import { useState } from "react";
import { Play } from "lucide-react";
import { embedUrl, mediaUrl, parseVideoUrl } from "@/lib/media";
import type { MediaAsset } from "@/types/database";

/** Plays a self-hosted file, else Vimeo, else YouTube. Shows a poster with a play button until tapped. */
export function VideoEmbed({ video, vimeo, youtube, poster, title }: { video: MediaAsset | null; vimeo: string | null; youtube: string | null; poster: MediaAsset | null; title: string }) {
  const [playing, setPlaying] = useState(false);
  const ext = parseVideoUrl(vimeo) ?? parseVideoUrl(youtube);
  if (!video && !ext) return null;
  return (
    <div className="letterbox relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
      {playing ? (
        video ? <video src={mediaUrl(video)} poster={poster ? mediaUrl(poster, { width: 1600 }) : undefined} controls autoPlay playsInline className="h-full w-full" /> : <iframe src={embedUrl(ext!, true)} title={title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen className="h-full w-full border-0" />
      ) : (
        <button onClick={() => setPlaying(true)} className="group absolute inset-0 z-[3] flex items-center justify-center" aria-label={`Play ${title}`}>
          {poster ? <img src={mediaUrl(poster, { width: 1600 })} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" /> : video ? <video src={mediaUrl(video)} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover opacity-80" /> : null}
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-paper text-ink transition group-hover:scale-105"><Play className="ml-1 h-7 w-7 fill-current" /></span>
        </button>
      )}
    </div>
  );
}
