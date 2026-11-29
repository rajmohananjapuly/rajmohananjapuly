"use server";
import { requireAdmin, AuthError } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { mediaMetaSchema, registerMediaSchema } from "@/lib/validation";
import { ALLOWED_MIME, maxBytesFor, mediaTypeFor } from "@/lib/media";
import { fail, ok, zodErrors, type ActionResult } from "@/lib/result";
import { revalidateProject } from "./revalidate";
import type { MediaAsset } from "@/types/database";

function handle(e: unknown): ActionResult<never> {
  if (e instanceof AuthError) return fail(e.message);
  return fail(e instanceof Error ? e.message : "Something went wrong");
}

/** Server-side gate before an upload starts: validates type/size and hands back the storage path to use. */
export async function prepareUpload(input: { file_name: string; mime_type: string; size_bytes: number }): Promise<ActionResult<{ path: string }>> {
  try {
    const { userId } = await requireAdmin();
    if (!ALLOWED_MIME.includes(input.mime_type)) return fail(`"${input.mime_type || "unknown"}" files are not allowed. Upload JPEG, PNG, WebP, GIF, AVIF, SVG, MP4, WebM or MOV.`);
    if (input.size_bytes > maxBytesFor(input.mime_type)) return fail("That file is larger than the limit for its type.");
    const ext = (input.file_name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8);
    const path = `${new Date().toISOString().slice(0, 7)}/${userId.slice(0, 8)}-${crypto.randomUUID()}.${ext}`;
    return ok({ path });
  } catch (e) { return handle(e); }
}

/** Records an uploaded object in media_assets. Called by the uploader after the storage upload succeeds. */
export async function registerMedia(input: unknown): Promise<ActionResult<MediaAsset>> {
  try {
    const { userId } = await requireAdmin();
    const parsed = registerMediaSchema.safeParse(input);
    if (!parsed.success) return fail("Invalid upload metadata", zodErrors(parsed.error));
    const sb = await supabaseServer();
    const row = { ...parsed.data, bucket: "media", type: mediaTypeFor(parsed.data.mime_type), uploaded_by: userId };
    const { data, error } = await sb.from("media_assets").insert(row).select("*").single();
    if (error) throw error;
    return ok(data as MediaAsset, "Uploaded");
  } catch (e) { return handle(e); }
}

export async function updateMediaMeta(id: string, input: unknown): Promise<ActionResult<MediaAsset>> {
  try {
    await requireAdmin();
    const parsed = mediaMetaSchema.safeParse(input);
    if (!parsed.success) return fail("Please fix the highlighted fields.", zodErrors(parsed.error));
    const sb = await supabaseServer();
    const { data, error } = await sb.from("media_assets").update(parsed.data).eq("id", id).select("*").single();
    if (error) throw error;
    revalidateProject();
    return ok(data as MediaAsset, "Saved");
  } catch (e) { return handle(e); }
}

export async function mediaUsage(id: string): Promise<ActionResult<{ kind: string; label: string; ref_id: string | null }[]>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    const { data, error } = await sb.rpc("media_usage", { mid: id });
    if (error) throw error;
    return ok((data as { kind: string; label: string; ref_id: string | null }[]) ?? []);
  } catch (e) { return handle(e); }
}

/** Deletes the storage object and the row. Refuses while the asset is still referenced. */
export async function deleteMedia(id: string): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    const { data: usage, error: uErr } = await sb.rpc("media_usage", { mid: id });
    if (uErr) throw uErr;
    const uses = (usage as { kind: string; label: string }[]) ?? [];
    if (uses.length) return fail(`Still in use by ${uses.map((u) => `${u.kind}: ${u.label}`).join(", ")}. Remove it there first.`);
    const { data: asset } = await sb.from("media_assets").select("bucket, path").eq("id", id).maybeSingle();
    if (!asset) return fail("Asset not found");
    const a = asset as { bucket: string; path: string };
    const { error: sErr } = await sb.storage.from(a.bucket).remove([a.path]);
    if (sErr && !/not found/i.test(sErr.message)) throw sErr;
    const { error } = await sb.from("media_assets").delete().eq("id", id);
    if (error) throw error;
    return ok(undefined, "Deleted");
  } catch (e) { return handle(e); }
}

export async function listMediaForPicker(opts: { q?: string; type?: "image" | "video" | "all" }): Promise<ActionResult<MediaAsset[]>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    let q = sb.from("media_assets").select("*").order("created_at", { ascending: false }).limit(120);
    if (opts.q) q = q.ilike("file_name", `%${opts.q.replace(/[%_]/g, "")}%`);
    if (opts.type && opts.type !== "all") q = q.eq("type", opts.type);
    const { data, error } = await q;
    if (error) throw error;
    return ok((data as MediaAsset[]) ?? []);
  } catch (e) { return handle(e); }
}
