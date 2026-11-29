import { env } from "@/lib/env";
import type { MediaAsset } from "@/types/database";

export const IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/svg+xml"];
export const VIDEO_MIME = ["video/mp4", "video/webm", "video/quicktime"];
export const ALLOWED_MIME = [...IMAGE_MIME, ...VIDEO_MIME];
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 5 * 1024 * 1024 * 1024;

export function mediaTypeFor(mime: string): "image" | "video" | "other" {
  if (IMAGE_MIME.includes(mime)) return "image";
  if (VIDEO_MIME.includes(mime)) return "video";
  return "other";
}

export function maxBytesFor(mime: string) {
  return mediaTypeFor(mime) === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
}

/** Public URL for an object in the `media` bucket. */
export function mediaUrl(asset: Pick<MediaAsset, "path" | "bucket"> | null | undefined, opts?: { width?: number; quality?: number }) {
  if (!asset) return "";
  const base = `${env.supabaseUrl}/storage/v1`;
  if (opts?.width && asset.path.match(/\.(jpe?g|png|webp|avif)$/i)) {
    // Image transformation endpoint (Supabase Pro). Falls back to the original on other plans.
    return `${base}/render/image/public/${asset.bucket}/${asset.path}?width=${opts.width}&quality=${opts.quality ?? 80}&resize=contain`;
  }
  return `${base}/object/public/${asset.bucket}/${asset.path}`;
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

/** Extracts an embeddable id from a Vimeo or YouTube URL. */
export function parseVideoUrl(url: string | null | undefined): { kind: "vimeo" | "youtube"; id: string } | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const m = u.pathname.match(/(\d{6,})/);
      return m ? { kind: "vimeo", id: m[1] } : null;
    }
    if (host === "youtu.be") return { kind: "youtube", id: u.pathname.slice(1).split("/")[0] };
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const v = u.searchParams.get("v");
      if (v) return { kind: "youtube", id: v };
      const m = u.pathname.match(/\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{6,})/);
      return m ? { kind: "youtube", id: m[1] } : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function embedUrl(v: { kind: "vimeo" | "youtube"; id: string }, autoplay = false) {
  return v.kind === "vimeo"
    ? `https://player.vimeo.com/video/${v.id}?${autoplay ? "autoplay=1&" : ""}title=0&byline=0&portrait=0&dnt=1`
    : `https://www.youtube-nocookie.com/embed/${v.id}?${autoplay ? "autoplay=1&" : ""}rel=0&modestbranding=1`;
}

export function slugify(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "untitled";
}
