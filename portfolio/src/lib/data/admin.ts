import { supabaseServer } from "@/lib/supabase/server";
import type { AdminOverview, Category, HomepageSettings, MediaAsset, Page, Project, ProjectFull, SiteSettings } from "@/types/database";

const PROJECT_SELECT = `*, category:categories(*), hero:media_assets!projects_hero_media_id_fkey(*), thumbnail:media_assets!projects_thumbnail_media_id_fkey(*),
  poster:media_assets!projects_poster_media_id_fkey(*), video:media_assets!projects_video_media_id_fkey(*), og:media_assets!projects_og_media_id_fkey(*),
  media:project_media(*, media:media_assets(*)), credits:project_credits(*), links:project_links(*)`;

export async function adminOverview() {
  const sb = await supabaseServer();
  const [{ data: stats }, { data: recent }, { data: uploads }] = await Promise.all([
    sb.rpc("admin_overview"),
    sb.from("projects").select("id, title, slug, status, updated_at, category:categories(name)").order("updated_at", { ascending: false }).limit(6),
    sb.from("media_assets").select("*").order("created_at", { ascending: false }).limit(8),
  ]);
  return {
    stats: (stats as AdminOverview | null) ?? { total: 0, published: 0, draft: 0, archived: 0, featured: 0, media: 0 },
    recent: (recent as unknown as (Pick<Project, "id" | "title" | "slug" | "status" | "updated_at"> & { category: { name: string } | null })[]) ?? [],
    uploads: (uploads as MediaAsset[]) ?? [],
  };
}

export async function adminListProjects(opts: { q?: string; status?: string; category?: string } = {}) {
  const sb = await supabaseServer();
  let query = sb.from("projects").select("*, category:categories(id, name, slug), thumbnail:media_assets!projects_thumbnail_media_id_fkey(*), hero:media_assets!projects_hero_media_id_fkey(*)").order("display_order").order("updated_at", { ascending: false });
  if (opts.q) query = query.ilike("title", `%${opts.q.replace(/[%_]/g, "")}%`);
  if (opts.status && opts.status !== "all") query = query.eq("status", opts.status);
  if (opts.category) query = query.eq("category_id", opts.category);
  const { data } = await query;
  return (data as unknown as (Project & { category: Pick<Category, "id" | "name" | "slug"> | null; thumbnail: MediaAsset | null; hero: MediaAsset | null })[]) ?? [];
}

export async function adminGetProject(id: string): Promise<ProjectFull | null> {
  const sb = await supabaseServer();
  const { data } = await sb.from("projects").select(PROJECT_SELECT).eq("id", id).maybeSingle();
  if (!data) return null;
  const p = data as ProjectFull;
  p.media = (p.media ?? []).sort((a, b) => a.display_order - b.display_order);
  p.credits = (p.credits ?? []).sort((a, b) => a.display_order - b.display_order);
  p.links = (p.links ?? []).sort((a, b) => a.display_order - b.display_order);
  return p;
}

export async function adminListCategories(): Promise<Category[]> {
  const sb = await supabaseServer();
  const { data } = await sb.from("categories").select("*, cover:media_assets(*)").order("display_order");
  return (data as Category[]) ?? [];
}

export async function adminListMedia(opts: { q?: string; type?: string; limit?: number } = {}): Promise<MediaAsset[]> {
  const sb = await supabaseServer();
  let query = sb.from("media_assets").select("*").order("created_at", { ascending: false }).limit(opts.limit ?? 200);
  if (opts.q) query = query.or(`file_name.ilike.%${opts.q.replace(/[%_,]/g, "")}%,alt_text.ilike.%${opts.q.replace(/[%_,]/g, "")}%`);
  if (opts.type && opts.type !== "all") query = query.eq("type", opts.type);
  const { data } = await query;
  return (data as MediaAsset[]) ?? [];
}

export async function adminListPages(): Promise<Page[]> {
  const sb = await supabaseServer();
  const { data } = await sb.from("pages").select("*, hero:media_assets(*)").order("display_order");
  return (data as Page[]) ?? [];
}

export async function adminGetPage(slug: string): Promise<Page | null> {
  const sb = await supabaseServer();
  const { data } = await sb.from("pages").select("*, hero:media_assets(*)").eq("slug", slug).maybeSingle();
  return (data as Page | null) ?? null;
}

export async function adminGetHomepage(): Promise<{ draft: HomepageSettings | null; published: HomepageSettings | null }> {
  const sb = await supabaseServer();
  const { data } = await sb.from("homepage_settings").select("*, hero:media_assets(*)");
  const rows = (data as HomepageSettings[]) ?? [];
  return { draft: rows.find((r) => r.state === "draft") ?? null, published: rows.find((r) => r.state === "published") ?? null };
}

export async function adminGetSettings(): Promise<SiteSettings | null> {
  const sb = await supabaseServer();
  const { data } = await sb.from("site_settings").select("*").eq("id", true).maybeSingle();
  return (data as SiteSettings | null) ?? null;
}

export async function adminListCredits(q?: string) {
  const sb = await supabaseServer();
  let query = sb.from("project_credits").select("*, project:projects(id, title, slug, status)").order("name");
  if (q) query = query.or(`name.ilike.%${q.replace(/[%_,]/g, "")}%,role.ilike.%${q.replace(/[%_,]/g, "")}%`);
  const { data } = await query;
  return (data as unknown as { id: string; project_id: string; role: string; name: string; display_order: number; project: { id: string; title: string; slug: string; status: string } | null }[]) ?? [];
}
