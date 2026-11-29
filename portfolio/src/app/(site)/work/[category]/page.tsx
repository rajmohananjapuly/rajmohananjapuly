import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getPublishedProjects } from "@/lib/data/public";
import { ProjectGrid } from "@/components/public/ProjectCard";
import { mediaUrl } from "@/lib/media";
export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params; const c = (await getCategories()).find((x) => x.slug === category);
  return { title: c?.name ?? "Work", description: c?.description ?? undefined };
}
export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const categories = await getCategories(); const c = categories.find((x) => x.slug === category);
  if (!c) notFound();
  const projects = await getPublishedProjects(category);
  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-32 sm:px-8">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-ink-2 px-6 py-12 sm:px-10 sm:py-16">
        {c.cover && <img src={mediaUrl(c.cover, { width: 1800 })} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />}
        <div className="relative"><p className="eyebrow rv mb-3">Category</p><h1 className="display rv text-[clamp(40px,6vw,88px)] font-bold">{c.name}</h1>{c.description && <p className="rv mt-4 max-w-[60ch] text-[17px] text-paper-2">{c.description}</p>}</div>
      </div>
      <div className="rv mt-8 flex flex-wrap gap-2"><Link href="/work" className="rounded-full border border-line px-4 py-2 text-[13.5px] text-paper-2 hover:text-paper">All</Link>{categories.map((x) => <Link key={x.id} href={`/work/${x.slug}`} className={`rounded-full px-4 py-2 text-[13.5px] ${x.id === c.id ? "bg-paper font-medium text-ink" : "border border-line text-paper-2 hover:text-paper"}`}>{x.name}</Link>)}</div>
      <div className="mt-10"><ProjectGrid projects={projects} /></div>
    </div>
  );
}
