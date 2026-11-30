import type { Metadata } from "next";
import Link from "next/link";
import { getCategories, getPublishedProjects } from "@/lib/data/public";
import { ProjectGrid } from "@/components/public/ProjectCard";
export const metadata: Metadata = { title: "Work" };
export const revalidate = 3600;
export default async function WorkPage() {
  const [projects, categories] = await Promise.all([getPublishedProjects(), getCategories()]);
  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-32 sm:px-8">
      <p className="eyebrow rv mb-3">Work</p>
      <h1 className="display rv text-[clamp(40px,6vw,88px)] font-bold">Every project, every department.</h1>
      <div className="rv mt-8 flex flex-wrap gap-2"><Link href="/work" className="rounded-full bg-paper px-4 py-2 text-[13.5px] font-medium text-ink">All</Link>{categories.map((c) => <Link key={c.id} href={`/work/${c.slug}`} className="rounded-full border border-line px-4 py-2 text-[13.5px] text-paper-2 hover:text-paper">{c.name}</Link>)}</div>
      <div className="mt-10"><ProjectGrid projects={projects} /></div>
    </div>
  );
}
