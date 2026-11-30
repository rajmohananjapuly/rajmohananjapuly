import Link from "next/link";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { VideoEmbed } from "./VideoEmbed";
import { Gallery } from "./Gallery";
import { Markdown } from "./Markdown";
import { mediaUrl } from "@/lib/media";
import type { ProjectFull } from "@/types/database";

/** The project viewing environment, shared by the public page and the admin preview. */
export function ProjectView({ project: p, neighbours, preview }: { project: ProjectFull; neighbours: { prev: { slug: string; title: string } | null; next: { slug: string; title: string } | null }; preview?: boolean }) {
  const gallery = p.media.filter((m) => m.role === "gallery");
  const bts = p.media.filter((m) => m.role === "bts");
  const hero = p.hero ?? p.thumbnail;
  const hasFilm = p.video || p.vimeo_url || p.youtube_url;
  const facts = [["Client", p.client], ["Production", p.production_company], ["Role", p.role], ["Year", p.year ? String(p.year) : null], ["Category", p.category?.name ?? null]].filter(([, v]) => v) as [string, string][];
  return (
    <article className="pb-24">
      <header className="relative isolate overflow-hidden">
        {hero && <img src={mediaUrl(hero, { width: 2000 })} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/40 to-ink/20" />
        <div className="mx-auto flex min-h-[70svh] max-w-[1400px] flex-col justify-end px-5 pb-12 pt-32 sm:px-8">
          <p className="eyebrow mb-4"><Link href={p.category ? `/work/${p.category.slug}` : "/work"} className="hover:text-paper">{p.category?.name ?? "Work"}</Link>{p.year ? ` · ${p.year}` : ""}</p>
          <h1 className="display max-w-[16ch] text-[clamp(40px,7vw,104px)] font-bold leading-[0.95]">{p.title}</h1>
          {p.short_description && <p className="mt-5 max-w-[60ch] text-[clamp(16px,1.5vw,20px)] leading-relaxed text-paper-2">{p.short_description}</p>}
        </div>
      </header>
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
        {hasFilm && <div className="rv -mt-2"><VideoEmbed video={p.video} vimeo={p.vimeo_url} youtube={p.youtube_url} poster={p.poster ?? p.thumbnail ?? p.hero} title={p.title} /></div>}
        <div className="mt-14 grid gap-12 lg:grid-cols-[1.6fr_1fr]">
          <div className="rv">{p.full_description ? <Markdown>{p.full_description}</Markdown> : <p className="text-paper-3">No description yet.</p>}
            {p.collaborators && <p className="mt-6 text-[14.5px] text-paper-3"><span className="text-paper-2">With</span> {p.collaborators}</p>}
          </div>
          <aside className="rv space-y-8" style={{ transitionDelay: "120ms" }}>
            {facts.length > 0 && <dl className="divide-y divide-line border-y border-line">{facts.map(([k, v]) => <div key={k} className="grid grid-cols-[110px_1fr] gap-3 py-3 text-[14px]"><dt className="text-paper-3">{k}</dt><dd className="text-paper">{v}</dd></div>)}</dl>}
            {p.credits.length > 0 && <div><p className="eyebrow mb-3">Credits</p><dl className="space-y-2">{p.credits.map((c) => <div key={c.id} className="grid grid-cols-[1fr_1fr] gap-3 text-[14px]"><dt className="text-paper-3">{c.role}</dt><dd className="text-paper">{c.name}</dd></div>)}</dl></div>}
            {p.links.length > 0 && <div><p className="eyebrow mb-3">Links</p><ul className="space-y-2">{p.links.map((l) => <li key={l.id}><a href={l.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-[14.5px] text-amber hover:underline">{l.label}<ExternalLink className="h-3.5 w-3.5" /></a></li>)}</ul></div>}
          </aside>
        </div>
        {gallery.length > 0 && <section className="mt-20"><p className="eyebrow rv">Stills</p><Gallery items={gallery} title={p.title} /></section>}
        {bts.length > 0 && <section className="mt-20"><p className="eyebrow rv">Behind the scenes</p><Gallery items={bts} title={`${p.title} behind the scenes`} /></section>}
        {!preview && (neighbours.prev || neighbours.next) && (
          <nav className="mt-24 grid gap-4 border-t border-line pt-8 sm:grid-cols-2" aria-label="More projects">
            {neighbours.prev ? <Link href={`/projects/${neighbours.prev.slug}`} className="group flex items-center gap-3 text-[15px] text-paper-2 hover:text-paper"><ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" /><span><span className="eyebrow block">Previous</span>{neighbours.prev.title}</span></Link> : <span />}
            {neighbours.next && <Link href={`/projects/${neighbours.next.slug}`} className="group flex items-center justify-end gap-3 text-right text-[15px] text-paper-2 hover:text-paper"><span><span className="eyebrow block">Next</span>{neighbours.next.title}</span><ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link>}
          </nav>
        )}
      </div>
    </article>
  );
}
