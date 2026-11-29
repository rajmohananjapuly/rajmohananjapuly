import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Avatar } from "@/components/Avatar";
import { RatingStars } from "@/components/RatingStars";
import { formatINR } from "@/lib/pricing";
import { MODE_ICONS, MODE_LABELS, splitCsv, type Mode } from "@/lib/constants";
import { formatDate } from "@/lib/format";

export default async function CompanionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const companion = await db.companionProfile.findUnique({
    where: { id },
    include: {
      user: true,
      categories: { include: { category: true } },
      reviews: { include: { author: true }, orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!companion) notFound();

  const modes = splitCsv(companion.modes) as Mode[];
  const languages = splitCsv(companion.languages);
  const interests = splitCsv(companion.interests);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/companions" className="text-sm text-muted hover:text-foreground">← Back to all companions</Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          {/* Header */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            {companion.user.avatarUrl ? (
              <div className="relative aspect-[4/5] w-full shrink-0 overflow-hidden rounded-[2rem] shadow-xl sm:w-64">
                <Image src={companion.user.avatarUrl} alt={companion.user.name} fill priority sizes="(max-width: 640px) 100vw, 256px" className="object-cover" />
              </div>
            ) : (
              <Avatar name={companion.user.name} size={112} />
            )}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-3xl font-extrabold sm:text-4xl">{companion.user.name}</h1>
                {companion.verified && <span className="sticker bg-lime text-ink">✔ ID verified</span>}
                {companion.backgroundChecked && <span className="sticker bg-ink text-white">🛡 Background checked</span>}
              </div>
              <p className="mt-1 text-lg text-muted">{companion.headline}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
                <RatingStars value={companion.ratingAvg} count={companion.ratingCount} size="md" />
                <span>📍 {companion.city}</span>
                <span>⏱ Replies in ~{companion.responseMinutes} min</span>
                <span>🎉 {companion.completedBookings} bookings completed</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {companion.categories.map(({ category }) => (
                  <Link key={category.id} href={`/companions?category=${category.slug}`} className="chip hover:bg-brand-soft">
                    {category.emoji} {category.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* About */}
          <section className="card p-6">
            <h2 className="text-lg font-semibold">About</h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed">{companion.bio}</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-muted">Ways to connect</div>
                <ul className="mt-1 space-y-1 text-sm">
                  {modes.map((m) => (
                    <li key={m}>{MODE_ICONS[m]} {MODE_LABELS[m]}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-muted">Languages</div>
                <div className="mt-1 text-sm">{languages.join(", ")}</div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-muted">Interests</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {interests.map((i) => (
                    <span key={i} className="chip">{i}</span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Reviews */}
          <section>
            <h2 className="text-lg font-semibold">Reviews</h2>
            {companion.reviews.length === 0 ? (
              <p className="mt-2 text-muted">No reviews yet. Be the first!</p>
            ) : (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {companion.reviews.map((r) => (
                  <li key={r.id} className="card p-4">
                    <div className="flex items-center gap-2">
                      <Avatar name={r.author.name} src={r.author.avatarUrl} size={32} />
                      <div className="flex-1">
                        <div className="text-sm font-semibold">{r.author.name}</div>
                        <div className="text-xs text-muted">{formatDate(r.createdAt)}</div>
                      </div>
                      <span className="text-amber-500">{"★".repeat(r.rating)}</span>
                    </div>
                    <p className="mt-2 text-sm">{r.comment}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Booking panel */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <div>
              <span className="display text-3xl font-extrabold">{formatINR(companion.hourlyRate)}</span>
              <span className="text-muted"> / hour</span>
            </div>
            <p className="mt-1 text-sm text-muted">
              {companion.minHours}–{companion.maxHours} hours per booking · pay after confirmation
            </p>
            <Link href={`/book/${companion.id}`} className="btn-brand mt-4 w-full">
              Book {companion.user.name.split(" ")[0]}
            </Link>
            <ul className="mt-4 space-y-1.5 text-xs text-muted">
              <li>✔ Free cancellation up to 2 hours before</li>
              <li>✔ Meet in public places only for in-person bookings</li>
              <li>✔ All chats and calls stay inside the app</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
