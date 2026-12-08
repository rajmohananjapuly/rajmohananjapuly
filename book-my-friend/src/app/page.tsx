import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getCity } from "@/lib/city";
import { CompanionCard } from "@/components/CompanionCard";
import { CategoryTile } from "@/components/CategoryTile";
import { Avatar } from "@/components/Avatar";
import { Rail } from "@/components/Rail";
import { SearchBar } from "@/components/SearchBar";
import { discoveryWindow, isFreeIn, isFreeNow, MOODS, whenWindow } from "@/lib/availability";
import { formatINR } from "@/lib/pricing";
import { nowMs } from "@/lib/format";

export default async function HomePage() {
  const [user, city] = await Promise.all([getCurrentUser(), getCity()]);
  const since30 = new Date(nowMs() - 30 * 86_400_000);
  const [categories, companions, reviews, trendingRows] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.companionProfile.findMany({
      where: { isActive: true, user: { status: "ACTIVE" } },
      include: { user: true, categories: { include: { category: true } }, bookings: { where: discoveryWindow(), select: { status: true, startAt: true, hours: true } } },
      orderBy: [{ ratingAvg: "desc" }, { ratingCount: "desc" }],
    }),
    db.review.findMany({ where: { rating: { gte: 4 } }, include: { author: true, companion: { include: { user: true } } }, orderBy: { createdAt: "desc" }, take: 3 }),
    db.booking.groupBy({ by: ["companionId"], where: { createdAt: { gte: since30 }, status: { not: "DECLINED" } }, _count: { _all: true }, orderBy: { _count: { companionId: "desc" } }, take: 8 }),
  ]);

  const all = companions.map((c) => ({ ...c, freeNow: isFreeNow(c.responseMinutes, c.bookings) }));
  const inCity = all.filter((c) => c.city === city);
  const online = all.filter((c) => /VIDEO|VOICE|CHAT/.test(c.modes));
  const tonight = whenWindow("tonight");
  const tonightList = (inCity.length ? inCity : online).filter((c) => isFreeIn(tonight, c.bookings)).slice(0, 8);
  const trendingIds = trendingRows.map((r) => r.companionId);
  const trending = trendingIds.map((id) => all.find((c) => c.id === id)).filter((c): c is (typeof all)[number] => !!c);
  const fresh = [...all].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 8);
  const budget = all.filter((c) => c.hourlyRate <= 400).slice(0, 8);
  const firstName = user?.name.split(" ")[0];

  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-6 sm:pt-10">
        <div className="grid gap-8 md:grid-cols-[1.1fr_0.9fr] md:items-center">
          <div>
            <div className="eyebrow">{firstName ? `Hi ${firstName} · ` : ""}{city} tonight</div>
            <h1 className="mt-2 text-[2.4rem] leading-[1.02] sm:text-6xl">
              Company, <span className="display-italic text-brand">by the hour.</span>
            </h1>
            <p className="mt-4 max-w-lg text-base text-muted sm:text-lg">
              A listener tonight. A plus-one on Saturday. A mentor before the interview. Verified people in {city}, for the moments you&apos;d rather not do alone.
            </p>
            <div className="mt-5 max-w-lg"><SearchBar city={city} /></div>
            <ul className="mt-4 flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <li key={m.key}>
                  <Link href={`${m.href}&city=${encodeURIComponent(city)}`} className="chip px-3.5 py-2 text-sm hover:border-ink hover:bg-ink hover:text-background">
                    <span>{m.emoji}</span> {m.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative mx-auto hidden w-full max-w-sm md:block">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] shadow-2xl shadow-black/50">
              <Image src="/images/hero-portrait.jpg" alt="Friends laughing over chai on the steps of a Fort Kochi café" fill priority sizes="40vw" className="object-cover" />
              <div className="img-overlay absolute inset-0" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <div className="eyebrow text-marigold">Saturday · Fort Kochi</div>
                <div className="display text-2xl text-white">Walk, chai, bookshops</div>
                <div className="text-sm text-white/80">2 hrs with Anjali · {formatINR(1116)} all in</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Offer strip */}
      <section className="mx-auto max-w-6xl px-4 pt-6">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-marigold/40 bg-marigold-soft px-4 py-3 text-sm">
          <span className="sticker bg-marigold text-background">OFFER</span>
          <span><strong>₹100 off your first booking</strong> with code <code className="rounded bg-background px-1.5 py-0.5 font-mono text-xs">FIRST100</code>. Applied automatically at checkout.</span>
        </div>
      </section>

      {/* Tonight */}
      {tonightList.length > 0 && (
        <Rail eyebrow={`● ${inCity.length ? city : "Online"} tonight`} title="Free this evening" href={`/companions?when=tonight&city=${encodeURIComponent(city)}`}>
          {tonightList.map((c) => (
            <div key={c.id} className="rail-item"><CompanionCard companion={c} /></div>
          ))}
        </Rail>
      )}

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-4 py-5">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <div className="eyebrow">Browse by kind</div>
            <h2 className="mt-0.5 text-xl sm:text-2xl">Twelve kinds of company</h2>
          </div>
        </div>
        <div className="rail">
          {categories.map((c) => (
            <div key={c.id} className="w-[40vw] shrink-0 snap-start sm:w-44"><CategoryTile category={c} size="sm" /></div>
          ))}
        </div>
      </section>

      {/* Trending */}
      {trending.length > 0 && (
        <Rail eyebrow="Most booked this month" title="Trending" href="/companions?sort=rating">
          {trending.map((c) => (
            <div key={c.id} className="rail-item"><CompanionCard companion={c} /></div>
          ))}
        </Rail>
      )}

      {/* Trust */}
      <section className="mx-auto max-w-6xl px-4 py-5">
        <div className="grid gap-3 rounded-2xl border border-border bg-card p-5 sm:grid-cols-4 sm:p-6">
          <div className="sm:col-span-1">
            <div className="eyebrow">Read this first</div>
            <h2 className="mt-1 text-xl sm:text-2xl">Not a dating app. <span className="display-italic text-brand">On purpose.</span></h2>
          </div>
          {[
            ["🪪", "Everyone is verified", "Government ID and a selfie before the first booking."],
            ["🏙️", "Public places only", "Cafés, parks, events, malls. No homes, no hotel rooms."],
            ["🤍", "Platonic, always", "Any romantic or sexual ask ends the booking and the account."],
          ].map(([icon, t, d]) => (
            <div key={t}>
              <div className="text-xl">{icon}</div>
              <div className="mt-1 font-bold">{t}</div>
              <p className="mt-0.5 text-sm text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Under 400 */}
      {budget.length > 0 && (
        <Rail eyebrow="Easy on the wallet" title="Under ₹400 an hour" href="/companions?maxRate=400">
          {budget.map((c) => (
            <div key={c.id} className="rail-item"><CompanionCard companion={c} /></div>
          ))}
        </Rail>
      )}

      {/* New */}
      {fresh.length > 0 && (
        <Rail eyebrow="Just joined" title="New on Book My Friend" href="/companions?sort=reply">
          {fresh.map((c) => (
            <div key={c.id} className="rail-item"><CompanionCard companion={c} /></div>
          ))}
        </Rail>
      )}

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-5">
          <div className="eyebrow">In their words</div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="rounded-2xl border border-border bg-card p-5">
                <blockquote className="display-italic text-lg leading-snug">&ldquo;{r.comment}&rdquo;</blockquote>
                <figcaption className="mt-4 flex items-center gap-2 text-xs text-muted">
                  <Avatar name={r.author.name} src={r.author.avatarUrl} size={28} />
                  <span><strong className="text-ink">{r.author.name.split(" ")[0]}</strong> about {r.companion.user.name.split(" ")[0]} · <span className="text-marigold">{"★".repeat(r.rating)}</span></span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Earn */}
      <section className="mx-auto max-w-6xl px-4 py-6">
        <div className="grid overflow-hidden rounded-2xl border border-border bg-card md:grid-cols-2">
          <div className="p-7 sm:p-10">
            <div className="eyebrow text-marigold">Earn as a friend</div>
            <h2 className="mt-2 text-2xl sm:text-3xl">Good listener? <span className="display-italic text-marigold">Great company?</span></h2>
            <p className="mt-3 text-muted">Set your rate and hours. Decline anything. Most friends earn ₹300–₹900 an hour by showing up and being kind.</p>
            <Link href="/become-a-friend" className="btn-brand mt-5">Start your profile →</Link>
          </div>
          <div className="relative min-h-56">
            <Image src="/images/hero-wide.jpg" alt="Friends on a rooftop in Bengaluru" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
          </div>
        </div>
      </section>
    </>
  );
}
