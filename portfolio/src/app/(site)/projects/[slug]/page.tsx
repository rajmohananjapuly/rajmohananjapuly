import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProjectBySlug, getProjectNeighbours } from "@/lib/data/public";
import { ProjectView } from "@/components/public/ProjectView";
import { mediaUrl } from "@/lib/media";
export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const p = await getProjectBySlug(slug);
  if (!p) return { title: "Not found" };
  const img = p.og ?? p.hero ?? p.thumbnail;
  return { title: p.meta_title ?? p.title, description: p.meta_description ?? p.short_description ?? undefined, openGraph: { title: p.meta_title ?? p.title, description: p.meta_description ?? p.short_description ?? undefined, images: img ? [{ url: mediaUrl(img, { width: 1200 }) }] : undefined, type: "article" } };
}
export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();
  const neighbours = await getProjectNeighbours(project);
  return <ProjectView project={project} neighbours={neighbours} />;
}
