import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { CompanionCard } from "@/components/CompanionCard";
import { CITIES, MODES, MODE_LABELS, splitCsv } from "@/lib/constants";
import { freeNowWindow, isFreeNow } from "@/lib/availability";

type Search = { category?: string; city?: string; mode?: string; maxRate?: string; sort?: string; when?: string; lang?: string };

export const metadata = { title: "Explore" };

export default async function CompanionsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const category = sp.category || undefined;
  const city = sp.city?.trim() || undefined;
  const mode = MODES.includes(sp.mode as (typeof MODES)[number]) ? sp.mode : undefined;
  const maxRate = sp.maxRate ? Number(sp.maxRate) : undefined;
  const sort = sp.sort ?? "rating";
  const whenNow = sp.when === "now";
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
      },
      include: { user: true, categories: { include: { category: true } }, bookings: { where: freeNowWindow(), select: { status: true, startAt: true, hours: true } } },
      orderBy:
        sort === "price_asc" ? [{ hourlyRate: "asc" }]
        : sort === "price_desc" ? [{ hourlyRate: "desc" }]
        : sort === "reply" ? [{ responseMinutes: "asc" }]
        : [{ ratingAvg: "desc" }, { ratingCount: "desc" }],
    }),
  ]);

  const languages = Array.from(new Set(rows.flatMap((c) => splitCsv(c.languages)))).sort();
  let companions = rows.map((c) => ({ ...c, freeNow: isFreeNow(c.responseMinutes, c.bookings), sharedLanguage: lang && splitCsv(c.languages).includes(lang) ? lang : null }));
  if (whenNow) companions = companions.filter((c) => c.freeNow);
  const activeCategory = categories.find((c) => c.slug === category);

  const link = (patch: Partial<Search>) => {
    const params = new URLSearchParams();
    const merged = { ...sp, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const qs = params.toString();
    return `/companions${qs ? `?${qs}` : ""}`;
  };

  const title = whenNow ? "Free in the next two hours" : activeCategory ? activeCategory.name : "Find your person";
  const subtitle = whenNow ? "No bookings on their calendar and they reply fast. Message them now, meet within the hour." : activeCategory?.description ?? `Verified, platonic company in ${user?.city ?? "your city"} and online. Book by the hour.`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <div className="relative mb-5 overflow-hidden rounded-2xl bg-ink text-white">
        {activeCategory?.imageUrl && <Image src={activeCategory.imageUrl} alt="" fill sizes="100vw" className="object-cover opacity-50" priority />}
        <div className="img-overlay absolute inset-0" />
        <div className="relative px-5 py-8 sm:px-10 sm:py-12">
          <div className="eyebrow text-marigold">{whenNow ? "● Right now" : activeCategory ? `${activeCategory.emoji} Category` : "Explore"}</div>
          <h1 className="mt-2 text-3xl sm:text-5xl">{title}</h1>
          <p className="mt-2 max-w-xl text-sm text-white/80 sm:text-base">{subtitle}</p>
        </div>
      </div>

      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        <Link href={link({ category: undefined })} className={`chip whitespace-nowrap ${!category ? "chip-active" : ""}`}>All</Link>
        <Link href={link({ when: whenNow ? undefined : "now" })} className={`chip whitespace-nowrap ${whenNow ? "chip-active" : "border-marigold bg-marigold-soft"}`}>● Free now</Link>
        {categories.map((c) => (
          <Link key={c.id} href={link({ category: c.slug })} className={`chip whitespace-nowrap ${category === c.slug ? "chip-active" : ""}`}>
            {c.emoji} {c.name}
          </Link>
        ))}
      </div>

      <form className="card mb-6 grid gap-2 p-2 sm:grid-cols-6">
        {category && <input type="hidden" name="category" value={category} />}
        {whenNow && <input type="hidden" name="when" value="now" />}
        <select name="city" className="input" defaultValue={city ?? ""}>
          <option value="">Any city</option>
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
          <p className="mt-1 text-sm text-muted">{whenNow ? "Try without the Free now filter, or pick a voice or video call: those need no travel time." : "Loosen a filter or try another city."}</p>
          <Link href="/companions" className="btn-secondary mt-4">Clear filters</Link>
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">{companions.length} {companions.length === 1 ? "person" : "people"}{whenNow ? " free now" : ""}</p>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {companions.map((c) => (
              <CompanionCard key={c.id} companion={c} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
