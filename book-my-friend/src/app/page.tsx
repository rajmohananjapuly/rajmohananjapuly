import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCity } from "@/lib/city";
import { TicketCard } from "@/components/TicketCard";
import { CategoryTile } from "@/components/CategoryTile";
import { Avatar } from "@/components/Avatar";
import { Rail } from "@/components/Rail";
import { SearchBar } from "@/components/SearchBar";
import { Marquee } from "@/components/Marquee";
import { HeroCarousel, type HeroSlide } from "@/components/HeroCarousel";
import { discoveryWindow, isFreeIn, isFreeNow, MOODS, whenWindow } from "@/lib/availability";
import { nowMs } from "@/lib/format";

export default async function HomePage() {
  const city = await getCity();
  const since30 = new Date(nowMs() - 30 * 86_400_000);
  const [categories, companions, reviews, trendingRows, counts] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.companionProfile.findMany({
      where: { isActive: true, user: { status: "ACTIVE" } },
      include: { user: true, categories: { include: { category: true } }, bookings: { where: discoveryWindow(), select: { status: true, startAt: true, hours: true } } },
      orderBy: [{ ratingAvg: "desc" }, { ratingCount: "desc" }],
    }),
    db.review.findMany({ where: { rating: { gte: 4 } }, include: { author: true, companion: { include: { user: true } } }, orderBy: { createdAt: "desc" }, take: 3 }),
    db.booking.groupBy({ by: ["companionId"], where: { createdAt: { gte: since30 }, status: { not: "DECLINED" } }, _count: { _all: true }, orderBy: { _count: { companionId: "desc" } }, take: 8 }),
    db.booking.count({ where: { status: "COMPLETED" } }),
  ]);

  const tonight = whenWindow("tonight");
  const all = companions.map((c) => ({ ...c, freeNow: isFreeNow(c.responseMinutes, c.bookings), freeTonight: isFreeIn(tonight, c.bookings) }));
  const inCity = all.filter((c) => c.city === city);
  const pool = inCity.length >= 3 ? inCity : all;
  const slides: HeroSlide[] = pool.filter((c) => c.user.avatarUrl).slice(0, 5).map((c) => ({
    id: c.id,
    name: c.user.name,
    first: c.user.name.split(" ")[0],
    headline: c.headline,
    avatarUrl: c.user.avatarUrl!,
    city: c.city,
    rate: c.hourlyRate,
    category: c.categories[0]?.category.name ?? "Friend",
    freeTonight: c.freeTonight,
    rating: c.ratingCount ? `★ ${c.ratingAvg.toFixed(1)}` : "New",
  }));
  const tonightList = pool.filter((c) => c.freeTonight).slice(0, 8);
  const freeNowCount = inCity.filter((c) => c.freeNow).length;
  const trendingIds = trendingRows.map((r) => r.companionId);
  const trending = trendingIds.map((id) => all.find((c) => c.id === id)).filter((c): c is (typeof all)[number] => !!c);
  const budget = all.filter((c) => c.hourlyRate <= 400).slice(0, 8);
  const ticker = [
    `${freeNowCount || tonightList.length} people free in ${city} right now`,
    `${all.length} verified companions across ${new Set(all.map((c) => c.city)).size} cities`,
    `${counts} hours of company booked so far`,
    "Platonic, always",
    "₹100 off your first hour with FIRST100",
    ...tonightList.slice(0, 4).map((c) => `${c.user.name.split(" ")[0]} is free this evening`),
  ];

  return (
    <>
      <HeroCarousel slides={slides} city={city} />
      <Marquee items={ticker} />

      {/* Moods */}
      <section className="mx-auto max-w-6xl px-4 pt-10">
        <div className="grid gap-6 md:grid-cols-[0.9fr_1.1fr] md:items-end">
          <div className="rise">
            <div className="eyebrow">Start here</div>
            <h2 className="giant mt-2 text-5xl sm:text-6xl">What do you<br /><span className="display-italic font-medium text-brand">need tonight?</span></h2>
          </div>
          <div className="rise rise-1">
            <SearchBar city={city} />
            <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {MOODS.map((m) => (
                <li key={m.key}>
                  <Link href={`${m.href}&city=${encodeURIComponent(city)}`} className="flex h-full items-start gap-2 rounded-xl border border-border bg-card p-3 text-sm font-semibold transition hover:-translate-y-0.5 hover:border-marigold/60 hover:bg-paper">
                    <span className="text-lg leading-none">{m.emoji}</span>
                    <span className="leading-snug">{m.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Tonight rail */}
      {tonightList.length > 0 && (
        <Rail eyebrow={`● ${inCity.length >= 3 ? city : "Online"} tonight`} title="Free this evening" href={`/companions?when=tonight&city=${encodeURIComponent(city)}`}>
          {tonightList.map((c, i) => (
            <div key={c.id} className="rail-item"><TicketCard companion={c} index={i} /></div>
          ))}
        </Rail>
      )}

      {/* Kinds */}
      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <div className="eyebrow">Twelve kinds of company</div>
            <h2 className="mt-1 text-2xl sm:text-3xl">Whoever you need, <span className="display-italic text-brand">someone&apos;s here.</span></h2>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {categories.map((c, i) => (
            <div key={c.id} className={`rise rise-${i % 4} ${i === 0 ? "col-span-2 row-span-2" : ""}`}>
              <CategoryTile category={c} size={i === 0 ? "fill" : "sm"} />
            </div>
          ))}
        </div>
      </section>

      {/* How it works: chai block with giant numerals */}
      <section className="mx-auto max-w-6xl px-4 py-6">
        <div className="relative overflow-hidden rounded-3xl bg-brand p-7 text-background sm:p-12">
          <div className="pointer-events-none absolute -right-10 -top-16 giant text-[18rem] leading-none text-background/10 sm:text-[26rem]">1</div>
          <div className="relative grid gap-8 md:grid-cols-[0.8fr_1.2fr]">
            <div>
              <div className="eyebrow text-background/70">How it works</div>
              <h2 className="giant mt-2 text-5xl sm:text-6xl">One hour.<br />Four taps.</h2>
              <p className="mt-4 max-w-sm text-background/85">You only pay once they say yes. Cancel free up to two hours before. Everything stays inside the app.</p>
            </div>
            <ol className="grid gap-4 sm:grid-cols-2">
              {[
                ["01", "Pick a vibe", "A listener, a plus-one, a mentor, a mum-for-an-afternoon."],
                ["02", "Pick an hour", "Tonight, tomorrow, the weekend. In person, video, voice or chat."],
                ["03", "They say yes", "Your request lands on their phone. Most reply within minutes."],
                ["04", "Meet. Then rate.", "Public place, your terms. Leave a review so the next person knows."],
              ].map(([n, t, d]) => (
                <li key={n} className="rounded-2xl bg-background/10 p-4 backdrop-blur-sm">
                  <div className="giant text-3xl text-marigold">{n}</div>
                  <div className="mt-1 font-bold">{t}</div>
                  <p className="mt-1 text-sm text-background/80">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {trending.length > 0 && (
        <Rail eyebrow="Most booked this month" title="Trending" href="/companions?sort=rating">
          {trending.map((c, i) => (
            <div key={c.id} className="rail-item"><TicketCard companion={c} index={i} /></div>
          ))}
        </Rail>
      )}

      {/* Pull quotes */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-10">
          <div className="eyebrow">In their words</div>
          <div className="mt-4 grid gap-6 md:grid-cols-3">
            {reviews.map((r, i) => (
              <figure key={r.id} className={`rise rise-${i}`}>
                <blockquote className="giant text-3xl leading-[1.05] text-ink sm:text-4xl">
                  <span className="text-marigold">“</span>{r.comment}<span className="text-marigold">”</span>
                </blockquote>
                <figcaption className="mt-4 flex items-center gap-2 text-xs text-muted">
                  <Avatar name={r.author.name} src={r.author.avatarUrl} size={28} />
                  <span><strong className="text-ink">{r.author.name.split(" ")[0]}</strong> about {r.companion.user.name.split(" ")[0]} · <span className="text-marigold">{"★".repeat(r.rating)}</span></span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Trust */}
      <section className="mx-auto max-w-6xl px-4 py-4">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3">
          {[
            ["Everyone is verified", "Government ID and a selfie before the first booking. Companions with the shield passed a background check."],
            ["Public places only", "Cafés, parks, events, malls. No homes, no hotel rooms, no exceptions."],
            ["Not a dating app. On purpose.", "Any romantic or sexual ask ends the booking and the account. Companions can decline anything."],
          ].map(([t, d], i) => (
            <div key={t} className="bg-card p-6">
              <div className="giant text-4xl text-marigold">{String(i + 1).padStart(2, "0")}</div>
              <div className="mt-2 font-bold">{t}</div>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {budget.length > 0 && (
        <Rail eyebrow="Easy on the wallet" title="Under ₹400 an hour" href="/companions?maxRate=400">
          {budget.map((c, i) => (
            <div key={c.id} className="rail-item"><TicketCard companion={c} index={i} /></div>
          ))}
        </Rail>
      )}

      {/* Earn */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="relative overflow-hidden rounded-3xl">
          <Image src="/images/hero-wide.jpg" alt="" fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/30" />
          <div className="relative p-8 sm:p-14">
            <div className="eyebrow text-marigold">Earn as a friend</div>
            <h2 className="giant mt-2 max-w-lg text-5xl sm:text-6xl">Good listener? <span className="display-italic font-medium text-marigold">Get paid for it.</span></h2>
            <p className="mt-4 max-w-md text-ink/85">Set your rate and hours. Decline anything. Most friends earn ₹300–₹900 an hour by showing up and being kind.</p>
            <Link href="/become-a-friend" className="btn-lime mt-6">Start your profile →</Link>
          </div>
        </div>
      </section>
    </>
  );
}
