import Link from "next/link";
import { db } from "@/lib/db";
import Image from "next/image";
import { CompanionCard } from "@/components/CompanionCard";
import { CITIES, MODES, MODE_LABELS } from "@/lib/constants";

type Search = { category?: string; city?: string; mode?: string; maxRate?: string; sort?: string };

export const metadata = { title: "Find a friend" };

export default async function CompanionsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const category = sp.category || undefined;
  const city = sp.city?.trim() || undefined;
  const mode = MODES.includes(sp.mode as (typeof MODES)[number]) ? sp.mode : undefined;
  const maxRate = sp.maxRate ? Number(sp.maxRate) : undefined;
  const sort = sp.sort ?? "rating";

  const [categories, companions] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.companionProfile.findMany({
      where: {
        isActive: true,
        ...(city ? { city: { contains: city } } : {}),
        ...(mode ? { modes: { contains: mode } } : {}),
        ...(maxRate ? { hourlyRate: { lte: maxRate } } : {}),
        ...(category ? { categories: { some: { category: { slug: category } } } } : {}),
      },
      include: { user: true, categories: { include: { category: true } } },
      orderBy:
        sort === "price_asc"
          ? [{ hourlyRate: "asc" }]
          : sort === "price_desc"
            ? [{ hourlyRate: "desc" }]
            : [{ ratingAvg: "desc" }, { ratingCount: "desc" }],
    }),
  ]);

  const activeCategory = categories.find((c) => c.slug === category);

  const link = (patch: Partial<Search>) => {
    const params = new URLSearchParams();
    const merged = { ...sp, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const qs = params.toString();
    return `/companions${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="relative mb-6 overflow-hidden rounded-[2rem] bg-ink text-white">
        {activeCategory?.imageUrl && (
          <Image src={activeCategory.imageUrl} alt="" fill sizes="100vw" className="object-cover opacity-60" priority />
        )}
        {!activeCategory && <div className="blob -right-10 -top-10 h-64 w-64 bg-violet/70" />}
        <div className="img-overlay absolute inset-0" />
        <div className="relative px-6 py-10 sm:px-10 sm:py-14">
          <div className="text-xs font-bold uppercase tracking-widest text-lime">{activeCategory ? "Category" : "Everyone"}</div>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">{activeCategory ? `${activeCategory.emoji} ${activeCategory.name}` : "Find your person"}</h1>
          <p className="mt-2 max-w-xl text-white/80">{activeCategory?.description ?? "Browse verified people. Book by the hour."}</p>
        </div>
      </div>

      {/* Category chips */}
      <div className="mb-4 flex gap-2 overflow-x-auto pb-2">
        <Link href={link({ category: undefined })} className={`chip whitespace-nowrap ${!category ? "chip-active" : ""}`}>All</Link>
        {categories.map((c) => (
          <Link key={c.id} href={link({ category: c.slug })} className={`chip whitespace-nowrap ${category === c.slug ? "chip-active" : ""}`}>
            {c.emoji} {c.name}
          </Link>
        ))}
      </div>

      {/* Filters */}
      <form className="card mb-6 grid gap-3 p-3 sm:grid-cols-5">
        {category && <input type="hidden" name="category" value={category} />}
        <select name="city" className="input" defaultValue={city ?? ""}>
          <option value="">Any city</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select name="mode" className="input" defaultValue={mode ?? ""}>
          <option value="">Any mode</option>
          {MODES.map((m) => (
            <option key={m} value={m}>{MODE_LABELS[m]}</option>
          ))}
        </select>
        <select name="maxRate" className="input" defaultValue={maxRate ?? ""}>
          <option value="">Any price</option>
          <option value="300">Up to ₹300/hr</option>
          <option value="500">Up to ₹500/hr</option>
          <option value="800">Up to ₹800/hr</option>
        </select>
        <select name="sort" className="input" defaultValue={sort}>
          <option value="rating">Top rated</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
        <button className="btn-primary">Apply filters</button>
      </form>

      {companions.length === 0 ? (
        <div className="card p-10 text-center text-muted">
          No companions match these filters yet.{" "}
          <Link href="/companions" className="text-brand underline">Clear filters</Link>
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">{companions.length} companion{companions.length === 1 ? "" : "s"} available</p>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {companions.map((c) => (
              <CompanionCard key={c.id} companion={c} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
