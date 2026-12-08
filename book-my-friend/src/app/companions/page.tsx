import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { TicketCard } from "@/components/TicketCard";
import { CITIES, MODES, MODE_LABELS, splitCsv } from "@/lib/constants";
import { discoveryWindow, isFreeIn, isFreeNow, WHEN_LABELS, whenWindow, type When } from "@/lib/availability";
import { SearchBar } from "@/components/SearchBar";
import { getCity } from "@/lib/city";

type Search = { category?: string; city?: string; mode?: string; maxRate?: string; sort?: string; when?: string; lang?: string; q?: string };
const WHENS: When[] = ["now", "tonight", "tomorrow", "weekend"];

export const metadata = { title: "Explore" };

export default async function CompanionsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const homeCity = await getCity();
  const category = sp.category || undefined;
  const city = sp.city === "all" ? undefined : sp.city?.trim() || homeCity;
  const q = sp.q?.trim() || undefined;
  const mode = MODES.includes(sp.mode as (typeof MODES)[number]) ? sp.mode : undefined;
  const maxRate = sp.maxRate ? Number(sp.maxRate) : undefined;
  const sort = sp.sort ?? "rating";
  const when = WHENS.includes(sp.when as When) ? (sp.when as When) : undefined;
  const whenNow = when === "now";
  const lang = sp.lang?.trim() || undefined;

  const [categories, rows] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.companionProfile.findMany({
      where: {
        isActive: true,
        user: { status: "ACTIVE" },
        ...(city ? { city: { contains: city } } : {}),
        ...(mode ? { modes: { contains: mode } } : {}),
        ...(maxRate ? { hourlyRate: { lte: maxRate } } : {}),
        ...(lang ? { languages: { contains: lang } } : {}),
        ...(category ? { categories: { some: { category: { slug: category } } } } : {}),
        ...(q ? { OR: [{ headline: { contains: q } }, { bio: { contains: q } }, { interests: { contains: q } }, { languages: { contains: q } }, { user: { name: { contains: q } } }, { categories: { some: { category: { name: { contains: q } } } } }] } : {}),
      },
      include: { user: true, categories: { include: { category: true } }, bookings: { where: discoveryWindow(), select: { status: true, startAt: true, hours: true } } },
      orderBy:
        sort === "price_asc" ? [{ hourlyRate: "asc" }]
        : sort === "price_desc" ? [{ hourlyRate: "desc" }]
        : sort === "reply" ? [{ responseMinutes: "asc" }]
        : [{ ratingAvg: "desc" }, { ratingCount: "desc" }],
    }),
  ]);

  const languages = Array.from(new Set(rows.flatMap((c) => splitCsv(c.languages)))).sort();
  let companions = rows.map((c) => ({ ...c, freeNow: isFreeNow(c.responseMinutes, c.bookings), sharedLanguage: lang && splitCsv(c.languages).includes(lang) ? lang : null }));
  if (when) {
    const w = whenWindow(when);
    companions = companions.filter((c) => (when === "now" ? c.freeNow : isFreeIn(w, c.bookings)));
  }
  const activeCategory = categories.find((c) => c.slug === category);

  const link = (patch: Partial<Search>) => {
    const params = new URLSearchParams();
    const merged = { ...sp, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const qs = params.toString();
    return `/companions${qs ? `?${qs}` : ""}`;
  };

  const title = q ? `“${q}”` : whenNow ? "Free in the next two hours" : when ? `Free ${WHEN_LABELS[when].toLowerCase()}` : activeCategory ? activeCategory.name : city ? `People in ${city}` : "Find your person";
  const subtitle = q ? `${companions.length} ${companions.length === 1 ? "match" : "matches"} for your search` : whenNow ? "No bookings on their calendar and they reply fast. Message them now, meet within the hour." : when ? "At least two free hours in that window, going by their calendar." : activeCategory?.description ?? `Verified, platonic company${city ? ` in ${city}` : ""} and online. Book by the hour.`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <div className="relative mb-5 overflow-hidden rounded-2xl border border-border bg-paper text-ink">
        {activeCategory?.imageUrl && <Image src={activeCategory.imageUrl} alt="" fill sizes="100vw" className="object-cover opacity-50" priority />}
        <div className="img-overlay absolute inset-0" />
        <div className="relative px-5 py-6 sm:px-8 sm:py-8">
          <div className="eyebrow text-marigold">{whenNow ? "● Right now" : activeCategory ? `${activeCategory.emoji} Category` : "Explore"}</div>
          <h1 className="giant mt-2 text-5xl sm:text-7xl">{title}</h1>
          <p className="mt-2 max-w-xl text-sm text-muted sm:text-base">{subtitle}</p>
        </div>
      </div>

      <div className="mb-3"><SearchBar defaultValue={q} city={city} /></div>

      <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
        <span className="chip border-transparent bg-transparent px-0 text-muted">When</span>
        {WHENS.map((w) => (
          <Link key={w} href={link({ when: when === w ? undefined : w })} className={`chip whitespace-nowrap ${when === w ? "chip-active" : w === "now" ? "border-marigold/60" : ""}`}>
            {w === "now" ? "● " : ""}{WHEN_LABELS[w]}
          </Link>
        ))}
        <span className="mx-1 w-px bg-border" />
        <Link href={link({ city: city ? "all" : undefined })} className={`chip whitespace-nowrap ${!city ? "chip-active" : ""}`}>{city ? `Everywhere` : "✓ Everywhere"}</Link>
      </div>
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        <Link href={link({ category: undefined })} className={`chip whitespace-nowrap ${!category ? "chip-active" : ""}`}>All kinds</Link>
        {categories.map((c) => (
          <Link key={c.id} href={link({ category: c.slug })} className={`chip whitespace-nowrap ${category === c.slug ? "chip-active" : ""}`}>
            {c.emoji} {c.name}
          </Link>
        ))}
      </div>

      <form className="card mb-6 grid gap-2 p-2 sm:grid-cols-6">
        {category && <input type="hidden" name="category" value={category} />}
        {when && <input type="hidden" name="when" value={when} />}
        {q && <input type="hidden" name="q" value={q} />}
        <select name="city" className="input" defaultValue={city ?? "all"}>
          <option value="all">Any city</option>
          {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select name="mode" className="input" defaultValue={mode ?? ""}>
          <option value="">Any way to meet</option>
          {MODES.map((m) => <option key={m} value={m}>{MODE_LABELS[m]}</option>)}
        </select>
        <select name="lang" className="input" defaultValue={lang ?? ""}>
          <option value="">Any language</option>
          {languages.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <select name="maxRate" className="input" defaultValue={maxRate ?? ""}>
          <option value="">Any price</option>
          <option value="300">Up to ₹300/hr</option>
          <option value="500">Up to ₹500/hr</option>
          <option value="800">Up to ₹800/hr</option>
        </select>
        <select name="sort" className="input" defaultValue={sort}>
          <option value="rating">Top rated</option>
          <option value="reply">Fastest reply</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
        <button className="btn-primary">Apply</button>
      </form>

      {companions.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="display text-xl">Nobody matches that yet.</div>
          <p className="mt-1 text-sm text-muted">{when ? "Try another time, or pick a voice or video call: those need no travel time." : city ? `Nobody in ${city} matches yet. Try everywhere, or an online mode.` : "Loosen a filter or try another search."}</p>
          <div className="mt-4 flex justify-center gap-2">
            {city && <Link href={link({ city: "all" })} className="btn-secondary">Search everywhere</Link>}
            <Link href="/companions?city=all" className="btn-ghost">Clear filters</Link>
          </div>
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">{companions.length} {companions.length === 1 ? "person" : "people"}{when ? ` free ${WHEN_LABELS[when].toLowerCase()}` : ""}{city ? ` in ${city}` : ""}</p>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {companions.map((c, i) => (
              <TicketCard key={c.id} companion={c} index={i} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
