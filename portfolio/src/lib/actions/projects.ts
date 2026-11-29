"use server";
import { requireAdmin, AuthError } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { creditSchema, galleryItemSchema, linkSchema, projectSchema, type ProjectInput } from "@/lib/validation";
import { fail, ok, zodErrors, type ActionResult } from "@/lib/result";
import { slugify } from "@/lib/media";
import { revalidateProject } from "./revalidate";
import type { Project, ProjectStatus } from "@/types/database";

function handle(e: unknown): ActionResult<never> {
  if (e instanceof AuthError) return fail(e.message);
  const msg = e instanceof Error ? e.message : "Something went wrong";
  if (/duplicate key.*slug/i.test(msg)) return fail("That slug is already in use. Choose another.", { slug: "Already in use" });
  return fail(msg);
}

export async function createProject(input: Partial<ProjectInput> & { title: string }): Promise<ActionResult<{ id: string; slug: string }>> {
  try {
    const { userId } = await requireAdmin();
    const parsed = projectSchema.safeParse({ ...input, slug: input.slug || slugify(input.title) });
    if (!parsed.success) return fail("Please fix the highlighted fields.", zodErrors(parsed.error));
    const sb = await supabaseServer();
    const { data: maxRow } = await sb.from("projects").select("display_order").order("display_order", { ascending: false }).limit(1).maybeSingle();
    const display_order = ((maxRow as { display_order: number } | null)?.display_order ?? 0) + 1;
    const { data, error } = await sb.from("projects").insert({ ...parsed.data, display_order, created_by: userId, updated_by: userId }).select("id, slug").single();
    if (error) throw error;
    revalidateProject(parsed.data.slug);
    return ok(data as { id: string; slug: string }, "Project created");
  } catch (e) { return handle(e); }
}

export async function updateProject(id: string, input: ProjectInput): Promise<ActionResult<Project>> {
  try {
    const { userId } = await requireAdmin();
    const parsed = projectSchema.safeParse(input);
    if (!parsed.success) return fail("Please fix the highlighted fields.", zodErrors(parsed.error));
    const sb = await supabaseServer();
    const { data: before } = await sb.from("projects").select("slug").eq("id", id).maybeSingle();
    const { data, error } = await sb.from("projects").update({ ...parsed.data, updated_by: userId }).eq("id", id).select("*").single();
    if (error) throw error;
    revalidateProject(parsed.data.slug, (before as { slug: string } | null)?.slug);
    return ok(data as Project, "Saved");
  } catch (e) { return handle(e); }
}

export async function setProjectStatus(id: string, status: ProjectStatus): Promise<ActionResult<Project>> {
  try {
    const { userId } = await requireAdmin();
    const sb = await supabaseServer();
    const { data, error } = await sb.from("projects").update({ status, updated_by: userId }).eq("id", id).select("*").single();
    if (error) throw error;
    const p = data as Project;
    revalidateProject(p.slug);
    return ok(p, status === "published" ? "Published" : status === "archived" ? "Archived" : "Moved to drafts");
  } catch (e) { return handle(e); }
}

export async function toggleProjectFlag(id: string, flag: "is_featured" | "show_on_homepage", value: boolean): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    const { data, error } = await sb.from("projects").update({ [flag]: value }).eq("id", id).select("slug").single();
    if (error) throw error;
    revalidateProject((data as { slug: string }).slug);
    return ok(undefined, "Updated");
  } catch (e) { return handle(e); }
}

export async function deleteProject(id: string): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    const { data, error } = await sb.from("projects").delete().eq("id", id).select("slug").maybeSingle();
    if (error) throw error;
    revalidateProject((data as { slug: string } | null)?.slug);
    return ok(undefined, "Project deleted");
  } catch (e) { return handle(e); }
}

export async function duplicateProject(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    const { data, error } = await sb.rpc("duplicate_project", { pid: id });
    if (error) throw error;
    revalidateProject();
    return ok({ id: data as string }, "Duplicated as a draft");
  } catch (e) { return handle(e); }
}

export async function reorderProjects(ids: string[]): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    const { error } = await sb.rpc("reorder_rows", { tbl: "projects", ids });
    if (error) throw error;
    revalidateProject();
    return ok(undefined, "Order saved");
  } catch (e) { return handle(e); }
}

// ----- credits -----
export async function saveCredits(projectId: string, credits: { role: string; name: string }[]): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const rows = credits.map((c) => creditSchema.parse(c));
    const sb = await supabaseServer();
    const { error: delErr } = await sb.from("project_credits").delete().eq("project_id", projectId);
    if (delErr) throw delErr;
    if (rows.length) {
      const { error } = await sb.from("project_credits").insert(rows.map((r, i) => ({ ...r, project_id: projectId, display_order: i + 1 })));
      if (error) throw error;
    }
    await touch(projectId);
    return ok(undefined, "Credits saved");
  } catch (e) { return handle(e); }
}

// ----- links -----
export async function saveLinks(projectId: string, links: { label: string; url: string; kind?: "external" | "bts" | "press" | "watch" }[]): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const rows = links.map((l) => linkSchema.parse(l));
    const sb = await supabaseServer();
    const { error: delErr } = await sb.from("project_links").delete().eq("project_id", projectId);
    if (delErr) throw delErr;
    if (rows.length) {
      const { error } = await sb.from("project_links").insert(rows.map((r, i) => ({ ...r, project_id: projectId, display_order: i + 1 })));
      if (error) throw error;
    }
    await touch(projectId);
    return ok(undefined, "Links saved");
  } catch (e) { return handle(e); }
}

// ----- gallery / BTS media -----
export async function saveProjectMedia(projectId: string, items: { media_id: string; role?: "gallery" | "bts"; caption?: string | null }[]): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const rows = items.map((i) => galleryItemSchema.parse(i));
    const sb = await supabaseServer();
    const { error: delErr } = await sb.from("project_media").delete().eq("project_id", projectId).in("role", ["gallery", "bts"]);
    if (delErr) throw delErr;
    if (rows.length) {
      const { error } = await sb.from("project_media").insert(rows.map((r, i) => ({ ...r, project_id: projectId, display_order: i + 1 })));
      if (error) throw error;
    }
    await touch(projectId);
    return ok(undefined, "Gallery saved");
  } catch (e) { return handle(e); }
}

async function touch(projectId: string) {
  const sb = await supabaseServer();
  const { data } = await sb.from("projects").update({ updated_at: new Date().toISOString() }).eq("id", projectId).select("slug").maybeSingle();
  revalidateProject((data as { slug: string } | null)?.slug);
}

export async function checkSlugAvailable(slug: string, excludeId?: string): Promise<boolean> {
  await requireAdmin();
  const sb = await supabaseServer();
  let q = sb.from("projects").select("id").eq("slug", slug);
  if (excludeId) q = q.neq("id", excludeId);
  const { data } = await q.limit(1);
  return !(data && data.length);
}
