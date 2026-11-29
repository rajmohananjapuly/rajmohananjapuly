import { getCategories, getNavPages, getSiteSettings } from "@/lib/data/public";
import { isSupabaseConfigured } from "@/lib/env";
import { Nav } from "@/components/public/Nav";
import { Footer } from "@/components/public/Footer";
import { RevealObserver } from "@/components/public/RevealObserver";
import { SetupNotice } from "@/components/public/SetupNotice";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) return <SetupNotice />;
  const [categories, pages, settings] = await Promise.all([getCategories(), getNavPages(), getSiteSettings()]);
  return (
    <>
      <Nav categories={categories} pages={pages} title={settings?.site_title ?? "Rajmohan Anjapuly"} />
      <main className="min-h-screen">{children}</main>
      <Footer settings={settings} pages={pages} />
      <RevealObserver />
    </>
  );
}
