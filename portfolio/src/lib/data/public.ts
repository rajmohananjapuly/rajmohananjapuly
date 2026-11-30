import { unstable_cache } from "next/cache";
import { supabasePublic } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { Category, HomepageSettings, MediaAsset, Page, Project, ProjectFull, SiteSettings } from "@/types/database";

export const TAGS = {
  projects: "projects",
  project: (slug: string) => `project:${slug}`,
  categories: "categories",
  pages: "pages",
  page: (slug: string) => `page:${slug}`,
  homepage: "homepage",
  settings: "settings",
};

const PROJECT_SELECT = `*, category:categories(*), hero:media_assets!projects_hero_media_id_fkey(*), thumbnail:media_assets!projects_thumbnail_media_id_fkey(*),
  poster:media_assets!projects_poster_media_id_fkey(*), video:media_assets!projects_video_media_id_fkey(*), og:media_assets!projects_og_media_id_fkey(*),
  media:project_media(*, media:media_assets(*)), credits:project_credits(*), links:project_links(*)`;

function sortRelations(p: ProjectFull): ProjectFull {
  p.media = (p.media ?? []).sort((a, b) => a.display_order - b.display_order);
  p.credits = (p.credits ?? []).sort((a, b) => a.display_order - b.display_order);
  p.links = (p.links ?? []).sort((a, b) => a.display_order - b.display_order);
  return p;
}

export const getSiteSettings = unstable_cache(
  async (): Promise<SiteSettings | null> => {
    if (!isSupabaseConfigured()) return null;
    const { data } = await supabasePublic().from("site_settings").select("*").eq("id", true).maybeSingle();
    return (data as SiteSettings | null) ?? null;
  },
  ["site-settings"],
  { tags: [TAGS.settings], revalidate: 3600 },
);

export const getCategories = unstable_cache(
  async (): Promise<Category[]> => {
    if (!isSupabaseConfigured()) return [];
    const { data } = await supabasePublic().from("categories").select("*, cover:media_assets(*)").eq("is_visible", true).order("display_order");
    return (data as Category[]) ?? [];
  },
  ["categories"],
  { tags: [TAGS.categories], revalidate: 3600 },
);

export const getNavPages = unstable_cache(
  async (): Promise<Pick<Page, "slug" | "title">[]> => {
    if (!isSupabaseConfigured()) return [];
    const { data } = await supabasePublic().from("pages").select("slug, title").eq("is_published", true).eq("show_in_nav", true).order("display_order");
    return (data as Pick<Page, "slug" | "title">[]) ?? [];
  },
  ["nav-pages"],
  { tags: [TAGS.pages], revalidate: 3600 },
);

export const getPage = (slug: string) =>
  unstable_cache(
    async (): Promise<Page | null> => {
      if (!isSupabaseConfigured()) return null;
      const { data } = await supabasePublic().from("pages").select("*, hero:media_assets(*)").eq("slug", slug).eq("is_published", true).maybeSingle();
      return (data as Page | null) ?? null;
    },
    ["page", slug],
    { tags: [TAGS.pages, TAGS.page(slug)], revalidate: 3600 },
  )();

export const getHomepage = unstable_cache(
  async (): Promise<{ settings: HomepageSettings | null; featured: ProjectFull[]; categories: Category[] }> => {
    if (!isSupabaseConfigured()) return { settings: null, featured: [], categories: [] };
    const sb = supabasePublic();
    const { data: settings } = await sb.from("homepage_settings").select("*, hero:media_assets(*)").eq("state", "published").maybeSingle();
    const s = settings as HomepageSettings | null;
    let featured: ProjectFull[] = [];
    if (s?.featured_project_ids?.length) {
      const { data } = await sb.from("projects").select(PROJECT_SELECT).in("id", s.featured_project_ids).eq("status", "published");
      const byId = new Map((data as ProjectFull[] | null)?.map((p) => [p.id, sortRelations(p)]));
      featured = s.featured_project_ids.map((id) => byId.get(id)).filter(Boolean) as ProjectFull[];
    } else {
      const { data } = await sb.from("projects").select(PROJECT_SELECT).eq("status", "published").eq("is_featured", true).order("display_order").limit(8);
      featured = ((data as ProjectFull[] | null) ?? []).map(sortRelations);
    }
    const allCats = await getCategories();
    const categories = s?.featured_category_ids?.length ? s.featured_category_ids.map((id) => allCats.find((c) => c.id === id)).filter(Boolean) as Category[] : allCats;
    return { settings: s, featured, categories };
  },
  ["homepage"],
  { tags: [TAGS.homepage, TAGS.projects, TAGS.categories], revalidate: 3600 },
);

export const getPublishedProjects = (categorySlug?: string) =>
  unstable_cache(
    async (): Promise<ProjectFull[]> => {
      if (!isSupabaseConfigured()) return [];
      let q = supabasePublic().from("projects").select(PROJECT_SELECT).eq("status", "published").order("display_order").order("published_at", { ascending: false });
      if (categorySlug) {
        const { data: cat } = await supabasePublic().from("categories").select("id").eq("slug", categorySlug).maybeSingle();
        if (!cat) return [];
        q = q.eq("category_id", (cat as { id: string }).id);
      }
      const { data } = await q;
      return ((data as ProjectFull[] | null) ?? []).map(sortRelations);
    },
    ["projects", categorySlug ?? "all"],
    { tags: [TAGS.projects, TAGS.categories], revalidate: 3600 },
  )();

export const getProjectBySlug = (slug: string) =>
  unstable_cache(
    async (): Promise<ProjectFull | null> => {
      if (!isSupabaseConfigured()) return null;
      const { data } = await supabasePublic().from("projects").select(PROJECT_SELECT).eq("slug", slug).eq("status", "published").maybeSingle();
      return data ? sortRelations(data as ProjectFull) : null;
    },
    ["project", slug],
    { tags: [TAGS.projects, TAGS.project(slug)], revalidate: 3600 },
  )();

/** Previous/next published project in the same category, for the project viewer. */
export const getProjectNeighbours = (project: Project) =>
  unstable_cache(
    async (): Promise<{ prev: Pick<Project, "slug" | "title"> | null; next: Pick<Project, "slug" | "title"> | null }> => {
      if (!isSupabaseConfigured()) return { prev: null, next: null };
      const sb = supabasePublic();
      let q = sb.from("projects").select("slug, title, display_order").eq("status", "published").order("display_order");
      if (project.category_id) q = q.eq("category_id", project.category_id);
      const { data } = await q;
      const list = (data as { slug: string; title: string }[] | null) ?? [];
      const i = list.findIndex((p) => p.slug === project.slug);
      return { prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
    },
    ["neighbours", project.slug],
    { tags: [TAGS.projects], revalidate: 3600 },
  )();

export type { MediaAsset };
