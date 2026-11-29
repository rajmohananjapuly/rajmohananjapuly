import type { MetadataRoute } from "next";
import { env, isSupabaseConfigured } from "@/lib/env";
import { getCategories, getNavPages, getPublishedProjects } from "@/lib/data/public";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.siteUrl;
  if (!isSupabaseConfigured()) return [{ url: base }];
  const [projects, categories, pages] = await Promise.all([getPublishedProjects(), getCategories(), getNavPages()]);
  return [
    { url: base, changeFrequency: "weekly", priority: 1 }, { url: `${base}/work`, changeFrequency: "weekly", priority: 0.9 },
    ...categories.map((c) => ({ url: `${base}/work/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...projects.map((p) => ({ url: `${base}/projects/${p.slug}`, lastModified: p.updated_at, priority: 0.7 })),
    ...pages.map((p) => ({ url: `${base}/${p.slug}`, priority: 0.5 })),
  ];
}
