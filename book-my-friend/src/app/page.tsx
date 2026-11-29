import Link from "next/link";
import { db } from "@/lib/db";
import { CompanionCard } from "@/components/CompanionCard";
import { Section } from "@/components/Section";

export default async function HomePage() {
  const [categories, featured] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.companionProfile.findMany({
      where: { isActive: true },
      include: { user: true, categories: { include: { category: true } } },
      orderBy: [{ ratingAvg: "desc" }, { ratingCount: "desc" }],
      take: 6,
    }),
  ]);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-soft to-background">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-2 md:items-center md:py-24">
          <div>
            <span className="chip chip-active">Verified · Platonic · Hourly</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight md:text-5xl">
              Someone to talk to, <span className="text-brand">whenever you need.</span>
            </h1>
            <p className="mt-4 max-w-lg text-lg text-muted">
              Book a friend, a listener, a mentor, a plus-one, or a parent-like presence by the hour. Real
              people, real conversations, on your terms.
            </p>
            <form action="/companions" className="mt-6 flex flex-col gap-2 sm:flex-row">
              <select name="category" className="input sm:w-56" defaultValue="">
                <option value="">Anyone</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.emoji} {c.name}
                  </option>
                ))}
              </select>
              <input name="city" className="input" placeholder="City (e.g. Kochi)" />
              <button className="btn-primary whitespace-nowrap">Find a friend</button>
            </form>
            <div className="mt-6 flex flex-wrap gap-6 text-sm text-muted">
              <span>✔ ID-verified companions</span>
              <span>✔ Pay only after confirmation</span>
              <span>✔ Cancel free up to 2 hrs before</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            {categories.slice(0, 6).map((c) => (
              <Link key={c.id} href={`/companions?category=${c.slug}`} className="card p-4 transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="text-3xl">{c.emoji}</div>
                <div className="mt-2 font-semibold">{c.name}</div>
                <div className="text-xs text-muted">{c.tagline}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <Section title="What kind of company do you need?" subtitle="Every booking is platonic, verified and covered by our safety rules.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.id} href={`/companions?category=${c.slug}`} className="card flex items-center gap-3 p-4 hover:bg-brand-soft">
              <span className="text-2xl">{c.emoji}</span>
              <div>
                <div className="font-semibold">{c.name}</div>
                <div className="text-xs text-muted">{c.tagline}</div>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      {/* How it works */}
      <section className="bg-card">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-2xl font-bold">How it works</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-4">
            {[
              ["1", "Choose", "Pick a category and browse verified companions near you or online."],
              ["2", "Book", "Choose a date, time, duration and how you want to meet: in person, video, voice or chat."],
              ["3", "Confirm & pay", "Your companion accepts the request. You pay securely in the app."],
              ["4", "Meet & rate", "Spend the time together, then leave a review to help the community."],
            ].map(([n, t, d]) => (
              <div key={n} className="flex gap-4">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand text-white font-bold">{n}</div>
                <div>
                  <div className="font-semibold">{t}</div>
                  <p className="text-sm text-muted">{d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured */}
      <Section
        title="Top-rated companions"
        subtitle="Loved by the community this month."
        action={<Link href="/companions" className="btn-secondary">See all</Link>}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((c) => (
            <CompanionCard key={c.id} companion={c} />
          ))}
        </div>
      </Section>

      {/* Become a friend CTA */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="card flex flex-col items-start justify-between gap-6 bg-gradient-to-r from-brand to-brand-dark p-8 text-white md:flex-row md:items-center">
          <div>
            <h3 className="text-2xl font-bold">Good listener? Great company?</h3>
            <p className="mt-1 text-white/90">Earn by the hour being there for people. Set your own rate and schedule.</p>
          </div>
          <Link href="/become-a-friend" className="btn bg-white text-brand-dark hover:bg-brand-soft">
            Become a friend
          </Link>
        </div>
      </section>
    </>
  );
}
