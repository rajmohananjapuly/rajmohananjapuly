import Link from "next/link";
import type { Page, SiteSettings } from "@/types/database";

export function Footer({ settings, pages }: { settings: SiteSettings | null; pages: Pick<Page, "slug" | "title">[] }) {
  const social = Object.entries(settings?.social ?? {}).filter(([, v]) => v);
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <p className="display text-[22px] font-bold">{settings?.site_title ?? "Rajmohan Anjapuly"}</p>
          {settings?.tagline && <p className="mt-1 text-[14.5px] text-paper-2">{settings.tagline}</p>}
          {settings?.contact_email && <p className="mt-4 text-[14.5px]"><a href={`mailto:${settings.contact_email}`} className="hover:text-amber">{settings.contact_email}</a></p>}
          {settings?.location && <p className="text-[13.5px] text-paper-3">{settings.location}</p>}
        </div>
        <div>
          <p className="eyebrow mb-3">Pages</p>
          <ul className="space-y-2 text-[14px]">{pages.map((p) => <li key={p.slug}><Link href={`/${p.slug}`} className="text-paper-2 hover:text-paper">{p.title}</Link></li>)}<li><Link href="/privacy" className="text-paper-2 hover:text-paper">Privacy</Link></li></ul>
        </div>
        <div>
          <p className="eyebrow mb-3">Elsewhere</p>
          <ul className="space-y-2 text-[14px]">{social.map(([k, v]) => <li key={k}><a href={v} target="_blank" rel="noopener" className="capitalize text-paper-2 hover:text-paper">{k}</a></li>)}</ul>
        </div>
      </div>
      <div className="border-t border-line px-5 py-5 text-center text-[12.5px] text-paper-3">{settings?.footer_text ?? `© ${new Date().getFullYear()} ${settings?.site_title ?? ""}`}</div>
    </footer>
  );
}
