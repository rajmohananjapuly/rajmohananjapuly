import Link from "next/link";
import { mediaUrl } from "@/lib/media";
import type { ProjectFull } from "@/types/database";

const span: Record<string, string> = { small: "", medium: "", large: "md:col-span-2 md:row-span-2", wide: "md:col-span-2", tall: "md:row-span-2" };

export function ProjectCard({ p, i = 0 }: { p: ProjectFull; i?: number }) {
  const img = p.thumbnail ?? p.hero ?? p.poster;
  return (
    <Link href={`/projects/${p.slug}`} className={`rv group relative block overflow-hidden rounded-2xl bg-ink-2 ${span[p.display_size] ?? ""}`} style={{ transitionDelay: `${(i % 6) * 60}ms` }}>
      <div className={`relative ${p.display_size === "tall" || p.display_size === "large" ? "aspect-[4/5] md:aspect-auto md:h-full md:min-h-[520px]" : "aspect-[16/10]"}`}>
        {img ? <img src={mediaUrl(img, { width: 1200 })} alt={img.alt_text ?? p.title} className="absolute inset-0 h-full w-full object-cover transition duration-[1.4s] ease-out-expo group-hover:scale-[1.04]" loading="lazy" /> : (
          <div className="absolute inset-0 flex items-end bg-[radial-gradient(90%_80%_at_10%_0%,rgba(242,169,59,0.35),transparent_60%),radial-gradient(80%_80%_at_100%_100%,rgba(98,199,217,0.25),transparent_60%),#141416]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
          <p className="eyebrow mb-1.5 text-paper-2">{p.category?.name ?? "Project"}{p.year ? ` · ${p.year}` : ""}</p>
          <h3 className="display text-[clamp(20px,2.2vw,30px)] font-bold leading-tight text-paper">{p.title}</h3>
          {p.short_description && <p className="mt-1 line-clamp-2 max-w-[48ch] text-[13.5px] text-paper-2 opacity-0 transition duration-500 group-hover:opacity-100">{p.short_description}</p>}
        </div>
      </div>
    </Link>
  );
}

export function ProjectGrid({ projects }: { projects: ProjectFull[] }) {
  if (!projects.length) return <p className="rounded-2xl border border-dashed border-line px-6 py-16 text-center text-paper-3">Nothing published here yet.</p>;
  return <div className="grid auto-rows-auto gap-4 md:grid-cols-3 md:auto-rows-[minmax(240px,auto)]">{projects.map((p, i) => <ProjectCard key={p.id} p={p} i={i} />)}</div>;
}
