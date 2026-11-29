import { revalidatePath, revalidateTag } from "next/cache";
import { TAGS } from "@/lib/data/public";

/** Clears the public caches that could show stale content for a project change. */
export function revalidateProject(slug?: string, previousSlug?: string) {
  revalidateTag(TAGS.projects);
  revalidateTag(TAGS.homepage);
  if (slug) revalidateTag(TAGS.project(slug));
  if (previousSlug && previousSlug !== slug) revalidateTag(TAGS.project(previousSlug));
  revalidatePath("/", "layout");
}
export function revalidateCategories() { revalidateTag(TAGS.categories); revalidateTag(TAGS.homepage); revalidateTag(TAGS.projects); revalidatePath("/", "layout"); }
export function revalidatePages(slug?: string) { revalidateTag(TAGS.pages); if (slug) revalidateTag(TAGS.page(slug)); revalidatePath("/", "layout"); }
export function revalidateHomepage() { revalidateTag(TAGS.homepage); revalidatePath("/"); }
export function revalidateSettings() { revalidateTag(TAGS.settings); revalidatePath("/", "layout"); }
