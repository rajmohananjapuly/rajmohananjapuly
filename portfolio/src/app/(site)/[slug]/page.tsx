import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPage, getSiteSettings } from "@/lib/data/public";
import { Markdown } from "@/components/public/Markdown";
import { mediaUrl } from "@/lib/media";
export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const p = await getPage(slug);
  return p ? { title: p.meta_title ?? p.title, description: p.meta_description ?? p.excerpt ?? undefined } : { title: "Not found" };
}
export default async function CmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();
  const settings = slug === "contact" ? await getSiteSettings() : null;
  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-32 sm:px-8">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow rv mb-3">{page.title}</p>
          <h1 className="display rv text-[clamp(36px,5vw,72px)] font-bold leading-[1]">{page.excerpt ?? page.title}</h1>
          {page.hero && <img src={mediaUrl(page.hero, { width: 1200 })} alt={page.hero.alt_text ?? ""} className="rv mt-8 w-full rounded-2xl" />}
          {settings && (
            <ul className="rv mt-8 space-y-2 text-[15px]">
              {settings.contact_email && <li><a className="hover:text-amber" href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a></li>}
              {settings.phone && <li className="text-paper-2">{settings.phone}</li>}
              {settings.location && <li className="text-paper-3">{settings.location}</li>}
              {Object.entries(settings.social).filter(([, v]) => v).map(([k, v]) => <li key={k}><a href={v} target="_blank" rel="noopener" className="capitalize text-paper-2 hover:text-paper">{k}</a></li>)}
            </ul>
          )}
        </div>
        <div className="rv" style={{ transitionDelay: "120ms" }}>
          {page.body ? <Markdown>{page.body}</Markdown> : null}
          {page.links.length > 0 && <ul className="mt-8 flex flex-wrap gap-2">{page.links.map((l, i) => <li key={i}><a href={l.url} target={l.url.startsWith("http") ? "_blank" : undefined} rel="noopener" className="rounded-full border border-line px-4 py-2 text-[13.5px] text-paper-2 hover:text-paper">{l.label}</a></li>)}</ul>}
        </div>
      </div>
    </div>
  );
}
