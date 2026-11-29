"use server";
import { requireAdmin, AuthError } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { categorySchema, homepageSchema, pageSchema, profileSchema, siteSettingsSchema } from "@/lib/validation";
import { fail, ok, zodErrors, type ActionResult } from "@/lib/result";
import { revalidateCategories, revalidateHomepage, revalidatePages, revalidateSettings } from "./revalidate";
import type { Category, HomepageSettings, Page, Profile, SiteSettings } from "@/types/database";

function handle(e: unknown): ActionResult<never> {
  if (e instanceof AuthError) return fail(e.message);
  const msg = e instanceof Error ? e.message : "Something went wrong";
  if (/duplicate key.*slug/i.test(msg)) return fail("That slug is already in use.", { slug: "Already in use" });
  return fail(msg);
}

// ---------- categories ----------
export async function saveCategory(id: string | null, input: unknown): Promise<ActionResult<Category>> {
  try {
    await requireAdmin();
    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) return fail("Please fix the highlighted fields.", zodErrors(parsed.error));
    const sb = await supabaseServer();
    let res;
    if (id) res = await sb.from("categories").update(parsed.data).eq("id", id).select("*").single();
    else {
      const { data: maxRow } = await sb.from("categories").select("display_order").order("display_order", { ascending: false }).limit(1).maybeSingle();
      res = await sb.from("categories").insert({ ...parsed.data, display_order: ((maxRow as { display_order: number } | null)?.display_order ?? 0) + 1 }).select("*").single();
    }
    if (res.error) throw res.error;
    revalidateCategories();
    return ok(res.data as Category, "Category saved");
  } catch (e) { return handle(e); }
}

export async function deleteCategory(id: string): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    const { count } = await sb.from("projects").select("id", { count: "exact", head: true }).eq("category_id", id);
    if (count) return fail(`${count} project${count === 1 ? " is" : "s are"} in this category. Move them first.`);
    const { error } = await sb.from("categories").delete().eq("id", id);
    if (error) throw error;
    revalidateCategories();
    return ok(undefined, "Category deleted");
  } catch (e) { return handle(e); }
}

export async function reorderCategories(ids: string[]): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    const { error } = await sb.rpc("reorder_rows", { tbl: "categories", ids });
    if (error) throw error;
    revalidateCategories();
    return ok(undefined, "Order saved");
  } catch (e) { return handle(e); }
}

// ---------- pages ----------
export async function savePage(id: string | null, input: unknown): Promise<ActionResult<Page>> {
  try {
    const { userId } = await requireAdmin();
    const parsed = pageSchema.safeParse(input);
    if (!parsed.success) return fail("Please fix the highlighted fields.", zodErrors(parsed.error));
    const sb = await supabaseServer();
    let prevSlug: string | undefined;
    if (id) { const { data } = await sb.from("pages").select("slug").eq("id", id).maybeSingle(); prevSlug = (data as { slug: string } | null)?.slug; }
    const res = id
      ? await sb.from("pages").update({ ...parsed.data, updated_by: userId }).eq("id", id).select("*").single()
      : await sb.from("pages").insert({ ...parsed.data, updated_by: userId }).select("*").single();
    if (res.error) throw res.error;
    revalidatePages(parsed.data.slug); if (prevSlug) revalidatePages(prevSlug);
    return ok(res.data as Page, "Page saved");
  } catch (e) { return handle(e); }
}

export async function deletePage(id: string): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    const { data, error } = await sb.from("pages").delete().eq("id", id).select("slug").maybeSingle();
    if (error) throw error;
    revalidatePages((data as { slug: string } | null)?.slug);
    return ok(undefined, "Page deleted");
  } catch (e) { return handle(e); }
}

export async function reorderPages(ids: string[]): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    const { error } = await sb.rpc("reorder_rows", { tbl: "pages", ids });
    if (error) throw error;
    revalidatePages();
    return ok(undefined, "Order saved");
  } catch (e) { return handle(e); }
}

// ---------- homepage ----------
export async function saveHomepageDraft(input: unknown): Promise<ActionResult<HomepageSettings>> {
  try {
    const { userId } = await requireAdmin();
    const parsed = homepageSchema.safeParse(input);
    if (!parsed.success) return fail("Please fix the highlighted fields.", zodErrors(parsed.error));
    const sb = await supabaseServer();
    const { data, error } = await sb.from("homepage_settings").upsert({ ...parsed.data, state: "draft", updated_by: userId }, { onConflict: "state" }).select("*").single();
    if (error) throw error;
    return ok(data as HomepageSettings, "Draft saved");
  } catch (e) { return handle(e); }
}

export async function publishHomepage(): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    const { error } = await sb.rpc("publish_homepage");
    if (error) throw error;
    revalidateHomepage();
    return ok(undefined, "Homepage published");
  } catch (e) { return handle(e); }
}

// ---------- site settings ----------
export async function saveSiteSettings(input: unknown): Promise<ActionResult<SiteSettings>> {
  try {
    const { userId } = await requireAdmin();
    const parsed = siteSettingsSchema.safeParse(input);
    if (!parsed.success) return fail("Please fix the highlighted fields.", zodErrors(parsed.error));
    const sb = await supabaseServer();
    const { data, error } = await sb.from("site_settings").upsert({ ...parsed.data, id: true, updated_by: userId }, { onConflict: "id" }).select("*").single();
    if (error) throw error;
    revalidateSettings();
    return ok(data as SiteSettings, "Settings saved");
  } catch (e) { return handle(e); }
}

// ---------- profile ----------
export async function saveProfile(input: unknown): Promise<ActionResult<Profile>> {
  try {
    const { userId } = await requireAdmin();
    const parsed = profileSchema.safeParse(input);
    if (!parsed.success) return fail("Please fix the highlighted fields.", zodErrors(parsed.error));
    const sb = await supabaseServer();
    const { data, error } = await sb.from("profiles").update(parsed.data).eq("id", userId).select("*").single();
    if (error) throw error;
    revalidatePages();
    return ok(data as Profile, "Profile saved");
  } catch (e) { return handle(e); }
}

export async function changePassword(newPassword: string): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    if (newPassword.length < 10) return fail("Use at least 10 characters.");
    const sb = await supabaseServer();
    const { error } = await sb.auth.updateUser({ password: newPassword });
    if (error) throw error;
    return ok(undefined, "Password updated");
  } catch (e) { return handle(e); }
}

// ---------- credits (cross-project edits) ----------
export async function updateCreditRow(id: string, input: { role: string; name: string }): Promise<ActionResult<undefined>> {
  try {
    await requireAdmin();
    const sb = await supabaseServer();
    const { error } = await sb.from("project_credits").update({ role: input.role.trim().slice(0, 120), name: input.name.trim().slice(0, 160) }).eq("id", id);
    if (error) throw error;
    const { revalidateProject } = await import("./revalidate");
    revalidateProject();
    return ok(undefined, "Credit saved");
  } catch (e) { return handle(e); }
}
