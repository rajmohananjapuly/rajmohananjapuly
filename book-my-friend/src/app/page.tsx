import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { CompanionCard } from "@/components/CompanionCard";
import { CategoryTile } from "@/components/CategoryTile";
import { Avatar } from "@/components/Avatar";
import { freeNowWindow, isFreeNow, MOODS } from "@/lib/availability";

export default async function HomePage() {
  const user = await getCurrentUser();
  const [categories, companions, reviews] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.companionProfile.findMany({
      where: { isActive: true, user: { status: "ACTIVE" } },
      include: { user: true, categories: { include: { category: true } }, bookings: { where: freeNowWindow(), select: { status: true, startAt: true, hours: true } } },
      orderBy: [{ ratingAvg: "desc" }, { ratingCount: "desc" }],
      take: 24,
    }),
    db.review.findMany({ where: { rating: { gte: 4 } }, include: { author: true, companion: { include: { user: true } } }, orderBy: { createdAt: "desc" }, take: 3 }),
  ]);
  const withFlags = companions.map((c) => ({ ...c, freeNow: isFreeNow(c.responseMinutes, c.bookings) }));
  const freeNow = withFlags.filter((c) => c.freeNow).slice(0, 4);
  const top = withFlags.slice(0, 6);
  const city = user?.city ?? "Kochi";

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-12 pt-10 md:grid-cols-[1.05fr_0.95fr] md:items-center md:pt-16">
          <div>
            <div className="eyebrow">Verified · Platonic · {city}</div>
            <h1 className="mt-3 text-[2.6rem] leading-[1.02] sm:text-6xl">
              Company, <span className="display-italic text-brand">by the hour.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted">
              A listener tonight. A plus-one on Saturday. A mentor before the interview. Someone&apos;s mum when yours is far away.
              Real people in your city, for the moments you&apos;d rather not do alone.
            </p>

            <div className="mt-7">
              <div className="text-sm font-semibold">What do you need right now?</div>
              <ul className="mt-2 flex flex-wrap gap-2">
                {MOODS.map((m) => (
                  <li key={m.key}>
                    <Link href={m.href} className="chip border-ink/15 bg-card px-3.5 py-2 text-sm hover:border-ink hover:bg-ink hover:text-white">
                      <span>{m.emoji}</span> {m.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
              <span><strong className="text-ink">ID-verified</strong> people</span>
              <span>Pay <strong className="text-ink">after</strong> they say yes</span>
              <span>Free cancel up to <strong className="text-ink">2 hrs</strong> before</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] border-4 border-card shadow-2xl shadow-ink/20">
              <Image src="/images/hero-portrait.jpg" alt="Friends laughing over chai on the steps of a Fort Kochi café" fill priority sizes="(max-width: 768px) 100vw, 40vw" className="object-cover" />
            </div>
            <div className="absolute -left-3 bottom-8 rounded-xl border border-border bg-card p-3 shadow-lg sm:-left-6">
              <div className="text-[11px] font-semibold text-muted">Saturday · 2 hrs · Fort Kochi</div>
              <div className="display text-sm">Walk, chai, bookshops</div>
              <div className="mt-1 text-xs font-bold text-brand">₹998 + fees</div>
            </div>
            <div className="absolute -right-2 top-6 rounded-xl bg-marigold p-3 shadow-lg sm:-right-4">
              <div className="display-italic text-sm text-ink">&ldquo;felt like an old friend&rdquo;</div>
            </div>
          </div>
        </div>
      </section>

      {/* Free now */}
      {freeNow.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-8">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <div className="eyebrow">● Free right now</div>
              <h2 className="mt-1 text-2xl sm:text-3xl">Free in the next two hours</h2>
              <p className="mt-1 text-sm text-muted">No bookings on their calendar and they reply fast.</p>
            </div>
            <Link href="/companions?when=now" className="btn-secondary px-4 py-2 text-xs sm:text-sm">See all</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {freeNow.map((c) => (
              <CompanionCard key={c.id} companion={c} />
            ))}
          </div>
        </section>
      )}

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-5">
          <div className="eyebrow">For whatever you&apos;re going through</div>
          <h2 className="mt-1 text-2xl sm:text-3xl">Twelve kinds of company</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => (
            <CategoryTile key={c.id} category={c} />
          ))}
        </div>
      </section>

      {/* Not a dating app */}
      <section className="mx-auto max-w-6xl px-4 py-6">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <div className="grid gap-6 md:grid-cols-[1fr_2fr] md:items-center">
            <div>
              <div className="eyebrow">Read this first</div>
              <h2 className="mt-1 text-2xl sm:text-3xl">Not a dating app. <span className="display-italic text-brand">On purpose.</span></h2>
            </div>
            <ul className="grid gap-4 sm:grid-cols-3">
              {[
                ["🪪", "Everyone is verified", "Government ID and a selfie before the first booking. Companions with the shield also passed a background check."],
                ["🏙️", "Public places only", "In-person bookings happen in cafés, parks, events and malls. No homes, no hotel rooms, no exceptions."],
                ["🤍", "Platonic, always", "Any romantic or sexual ask ends the booking and the account. Companions can decline anything, anytime."],
              ].map(([icon, t, d]) => (
                <li key={t}>
                  <div className="text-2xl">{icon}</div>
                  <div className="mt-2 font-bold">{t}</div>
                  <p className="mt-1 text-sm text-muted">{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Top rated */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <div className="eyebrow">Community favourites</div>
            <h2 className="mt-1 text-2xl sm:text-3xl">People worth your hour</h2>
          </div>
          <Link href="/companions" className="btn-secondary px-4 py-2 text-xs sm:text-sm">Explore everyone</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {top.map((c) => (
            <CompanionCard key={c.id} companion={c} />
          ))}
        </div>
      </section>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-6">
          <div className="eyebrow">In their words</div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="rounded-2xl border border-border bg-card p-5">
                <blockquote className="display-italic text-lg leading-snug">&ldquo;{r.comment}&rdquo;</blockquote>
                <figcaption className="mt-4 flex items-center gap-2 text-xs text-muted">
                  <Avatar name={r.author.name} src={r.author.avatarUrl} size={28} />
                  <span><strong className="text-ink">{r.author.name.split(" ")[0]}</strong> about {r.companion.user.name.split(" ")[0]} · {"★".repeat(r.rating)}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Earn */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid overflow-hidden rounded-2xl bg-ink text-white md:grid-cols-2">
          <div className="p-8 sm:p-10">
            <div className="eyebrow text-marigold">Earn as a friend</div>
            <h2 className="mt-2 text-3xl">Good listener? <span className="display-italic text-marigold">Great company?</span></h2>
            <p className="mt-3 text-white/80">Set your rate and hours. Decline anything. Most friends earn ₹300–₹900 an hour just by showing up and being kind.</p>
            <ul className="mt-4 space-y-1 text-sm text-white/70">
              <li>· You keep your full hourly rate; customers pay the platform fee</li>
              <li>· Weekly payouts to your UPI</li>
              <li>· Our safety team has your back, 24×7</li>
            </ul>
            <Link href="/become-a-friend" className="btn-lime mt-6">Start your profile →</Link>
          </div>
          <div className="relative min-h-64">
            <Image src="/images/hero-wide.jpg" alt="Friends on a rooftop in Bengaluru" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
          </div>
        </div>
      </section>
    </>
  );
}
