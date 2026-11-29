import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { CompanionCard } from "@/components/CompanionCard";
import { CategoryTile } from "@/components/CategoryTile";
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
      <section className="relative overflow-hidden">
        <div className="blob -left-24 top-10 h-72 w-72 bg-brand/30" />
        <div className="blob right-0 top-40 h-80 w-80 bg-violet/25" />
        <div className="blob bottom-0 left-1/3 h-64 w-64 bg-lime/50" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-10 md:grid-cols-[1.1fr_0.9fr] md:items-center md:pt-16">
          <div>
            <div className="flex flex-wrap gap-2">
              <span className="sticker -rotate-2 bg-lime text-ink">✔ verified people</span>
              <span className="sticker rotate-1 bg-ink text-white">platonic, always</span>
              <span className="sticker -rotate-1 bg-white text-ink">by the hour</span>
            </div>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
              Need someone to <span className="gradient-text">talk to?</span>
              <br />
              Book a friend.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted">
              A listener at 2am, a plus-one for the wedding, a mentor for the big interview, or just a chai buddy on a
              slow Sunday. Real people, real time, zero awkward.
            </p>
            <form action="/companions" className="mt-7 flex flex-col gap-2 rounded-3xl bg-white p-2 shadow-lg shadow-ink/5 sm:flex-row">
              <select name="category" className="input border-0 bg-background sm:w-56" defaultValue="">
                <option value="">I need a…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.emoji} {c.name}
                  </option>
                ))}
              </select>
              <input name="city" className="input border-0 bg-background" placeholder="in… (e.g. Kochi)" />
              <button className="btn-brand whitespace-nowrap">Find my person →</button>
            </form>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-muted">
              <span>🪪 ID-verified</span>
              <span>💸 Pay after they say yes</span>
              <span>🔁 Free cancel 2 hrs before</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] shadow-2xl shadow-violet/20 rotate-2">
              <Image src="/images/hero-portrait.jpg" alt="Friends laughing over chai in Fort Kochi" fill priority sizes="(max-width: 768px) 100vw, 40vw" className="object-cover" />
            </div>
            <div className="absolute -left-6 bottom-10 -rotate-6 rounded-2xl bg-white p-3 shadow-xl">
              <div className="text-xs font-semibold text-muted">Anjali · Friend</div>
              <div className="display text-sm font-extrabold">★ 4.9 · ₹499/hr</div>
            </div>
            <div className="absolute -right-4 top-8 rotate-6 rounded-2xl bg-lime p-3 shadow-xl">
              <div className="display text-sm font-extrabold text-ink">“felt like an old friend”</div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <Section eyebrow="Pick your vibe" title="Who do you need today?" subtitle="Every booking is platonic, verified and covered by our safety rules.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => (
            <CategoryTile key={c.id} category={c} />
          ))}
        </div>
      </Section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-12 text-white sm:px-10">
          <div className="blob -right-20 -top-20 h-72 w-72 bg-violet/60" />
          <div className="blob -bottom-24 -left-10 h-72 w-72 bg-brand/50" />
          <div className="relative">
            <div className="text-xs font-bold uppercase tracking-widest text-lime">How it works</div>
            <h2 className="mt-2 text-3xl font-extrabold">Four taps to company.</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-4">
              {[
                ["01", "Choose", "Pick a vibe and browse verified people near you or online."],
                ["02", "Book", "Date, time, hours, and how you want to meet: in person, video, voice or chat."],
                ["03", "They say yes", "Your person accepts. Only then you pay, securely in the app."],
                ["04", "Meet & rate", "Hang out. Then leave a review so the next person knows."],
              ].map(([n, t, d]) => (
                <div key={n} className="rounded-3xl bg-white/5 p-5 backdrop-blur">
                  <div className="display text-2xl font-extrabold text-lime">{n}</div>
                  <div className="mt-2 text-lg font-bold">{t}</div>
                  <p className="mt-1 text-sm text-white/70">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured */}
      <Section
        eyebrow="Community favourites"
        title="Top-rated people"
        subtitle="Loved by the community this month."
        action={<Link href="/companions" className="btn-secondary">See everyone</Link>}
      >
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {featured.map((c) => (
            <CompanionCard key={c.id} companion={c} />
          ))}
        </div>
      </Section>

      {/* Become a friend CTA */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="relative grid overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand via-[#ff6a8a] to-violet text-white md:grid-cols-2">
          <div className="p-8 sm:p-10">
            <div className="text-xs font-bold uppercase tracking-widest text-white/80">Earn on your terms</div>
            <h3 className="mt-2 text-3xl font-extrabold">Good listener? Great company?</h3>
            <p className="mt-2 text-white/90">Set your own rate and hours. Most friends earn ₹300–₹900 an hour just by showing up.</p>
            <Link href="/become-a-friend" className="btn-lime mt-6">Become a friend →</Link>
          </div>
          <div className="relative min-h-56">
            <Image src="/images/hero-wide.jpg" alt="Friends on a rooftop" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
          </div>
        </div>
      </section>
    </>
  );
}
