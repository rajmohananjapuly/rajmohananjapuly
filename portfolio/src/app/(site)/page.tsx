import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getHomepage } from "@/lib/data/public";
import { getSessionProfile } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { HeroIntro } from "@/components/public/HeroIntro";
import { ProjectGrid } from "@/components/public/ProjectCard";
import { mediaUrl } from "@/lib/media";
import type { HomepageSettings } from "@/types/database";

export const revalidate = 3600;

export default async function HomePage({ searchParams }: { searchParams: Promise<{ preview?: string }> }) {
  const sp = await searchParams;
  let { settings, featured, categories } = await getHomepage();
  // Admins can preview the unpublished draft with ?preview=1
  if (sp.preview === "1") {
    const session = await getSessionProfile();
    if (session?.profile?.role === "admin") {
      const sb = await supabaseServer();
      const { data } = await sb.from("homepage_settings").select("*, hero:media_assets(*)").eq("state", "draft").maybeSingle();
      if (data) settings = data as HomepageSettings;
    }
  }
  const hero = settings?.hero;
  const media = hero ? (hero.type === "video" ? <video src={mediaUrl(hero)} autoPlay muted loop playsInline className="absolute inset-0 -z-30 h-full w-full object-cover opacity-40" /> : <img src={mediaUrl(hero, { width: 2000 })} alt="" className="absolute inset-0 -z-30 h-full w-full object-cover opacity-40" />) : null;
  return (
    <>
      <HeroIntro title={settings?.intro_title ?? "Rajmohan Anjapuly"} opening={settings?.opening_text ?? null} intro={settings?.intro_body ?? null} media={media} />
      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
        <div className="rv mb-8 flex items-end justify-between gap-4"><div><p className="eyebrow mb-2">Selected work</p><h2 className="display text-[clamp(28px,4vw,52px)] font-bold">Featured projects</h2></div><Link href="/work" className="hidden items-center gap-1.5 text-[14.5px] text-paper-2 hover:text-paper sm:inline-flex">All work <ArrowRight className="h-4 w-4" /></Link></div>
        <ProjectGrid projects={featured} />
      </section>
      {categories.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-5 pb-24 sm:px-8">
          <p className="eyebrow rv mb-6">Explore by category</p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c, i) => (
              <li key={c.id} className="rv" style={{ transitionDelay: `${i * 70}ms` }}>
                <Link href={`/work/${c.slug}`} className="group relative block overflow-hidden rounded-2xl border border-line bg-ink-2 p-6 transition hover:border-line-2">
                  {c.cover && <img src={mediaUrl(c.cover, { width: 900 })} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25 transition duration-1000 group-hover:scale-105 group-hover:opacity-40" />}
                  <div className="relative"><h3 className="display text-[26px] font-bold">{c.name}</h3>{c.description && <p className="mt-1 max-w-[40ch] text-[14px] text-paper-2">{c.description}</p>}<span className="mt-5 inline-flex items-center gap-1.5 text-[13.5px] text-amber">View <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span></div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
