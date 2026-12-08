import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Avatar } from "@/components/Avatar";
import { formatINR, quote } from "@/lib/pricing";
import { MODE_ICONS, MODE_LABELS, splitCsv, type Mode } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { FIRST_HOUR, freeNowWindow, isFreeNow, replyLabel } from "@/lib/availability";

export default async function CompanionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const companion = await db.companionProfile.findUnique({
    where: { id },
    include: {
      user: true,
      categories: { include: { category: true } },
      reviews: { include: { author: true }, orderBy: { createdAt: "desc" }, take: 10 },
      bookings: { where: freeNowWindow(), select: { status: true, startAt: true, hours: true } },
    },
  });
  if (!companion || companion.user.status === "SUSPENDED") notFound();

  const bookedFor = await db.booking.groupBy({
    by: ["categoryId"],
    where: { companionId: companion.id, status: { in: ["CONFIRMED", "IN_PROGRESS", "COMPLETED"] } },
    _count: { _all: true },
    orderBy: { _count: { categoryId: "desc" } },
    take: 3,
  });
  const catById = new Map(companion.categories.map(({ category }) => [category.id, category]));

  const modes = splitCsv(companion.modes) as Mode[];
  const languages = splitCsv(companion.languages);
  const interests = splitCsv(companion.interests);
  const freeNow = isFreeNow(companion.responseMinutes, companion.bookings);
  const first = companion.user.name.split(" ")[0];
  // The script follows what people actually book this companion for, else their first category.
  const primary = (bookedFor[0] && catById.get(bookedFor[0].categoryId)) || companion.categories[0]?.category;
  const script = (primary && FIRST_HOUR[primary.slug]) || FIRST_HOUR.friend;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:py-8 md:pb-8">
      <Link href="/companions" className="text-sm text-muted hover:text-ink">← Explore</Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          <div className="relative -mx-4 overflow-hidden sm:mx-0 sm:rounded-3xl">
            <div className="relative aspect-[4/5] sm:aspect-[16/10]">
              {companion.user.avatarUrl ? (
                <Image src={companion.user.avatarUrl} alt={companion.user.name} fill priority sizes="(max-width: 1024px) 100vw, 66vw" className="object-cover object-[50%_25%]" />
              ) : (
                <div className="grid h-full w-full place-items-center bg-monsoon-soft"><Avatar name={companion.user.name} size={160} /></div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
              <div className="absolute left-4 top-4 flex gap-2 sm:left-6 sm:top-6">
                {freeNow && <span className="stamp">Free now</span>}
                {companion.verified && <span className="sticker bg-monsoon text-white">✔ ID verified</span>}
                {companion.backgroundChecked && <span className="sticker bg-background/80 text-ink backdrop-blur">🛡 Background checked</span>}
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-8">
                <div className="eyebrow">{companion.categories.map(({ category }) => category.name).join(" · ")}</div>
                <h1 className="giant mt-1 text-[16vw] text-ink sm:text-7xl lg:text-8xl">{first}</h1>
                <p className="display-italic mt-1 text-lg text-ink/85 sm:text-2xl">{companion.headline}</p>
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Rating", companion.ratingCount ? `★ ${companion.ratingAvg.toFixed(1)} (${companion.ratingCount})` : "New"],
              ["Replies", replyLabel(companion.responseMinutes).replace("Replies ", "")],
              ["Hours booked", String(companion.completedBookings)],
              ["City", companion.city],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-border bg-card px-3 py-2.5">
                <dt className="text-[10px] font-bold uppercase tracking-widest text-muted">{k}</dt>
                <dd className="display truncate text-lg" title={v}>{v}</dd>
              </div>
            ))}
          </dl>

          <section className="card p-6">
            <h2 className="text-2xl">About <span className="display-italic text-brand">{companion.user.name}</span></h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed">{companion.bio}</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-muted">Ways to meet</div>
                <ul className="mt-1 space-y-1 text-sm">
                  {modes.map((m) => <li key={m}>{MODE_ICONS[m]} {MODE_LABELS[m]}</li>)}
                </ul>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-muted">Speaks</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {languages.map((l) => <span key={l} className="chip">{l}</span>)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-muted">Into</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {interests.map((i) => <span key={i} className="chip">{i}</span>)}
                </div>
              </div>
            </div>
            {bookedFor.length > 0 && (
              <div className="mt-5 hairline pt-4 text-sm">
                <span className="font-semibold">People book {first} for:</span>{" "}
                {bookedFor.map((b, i) => {
                  const c = catById.get(b.categoryId);
                  return c ? <span key={b.categoryId}>{i > 0 ? ", " : ""}{c.emoji} {c.name} ({b._count._all})</span> : null;
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-marigold/40 bg-marigold-soft p-6">
            <div className="eyebrow">No awkward first minutes</div>
            <h2 className="mt-1 text-2xl">How an hour with {first} <span className="display-italic">usually goes</span></h2>
            <ol className="mt-3 grid gap-2 sm:grid-cols-2">
              {script.map((s, i) => (
                <li key={s} className="flex gap-3 text-sm">
                  <span className="display shrink-0 text-lg text-brand">{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-muted">Tell {first} what you&apos;d like in the booking notes. Companions can decline anything that doesn&apos;t fit the rules.</p>
          </section>

          <section>
            <h2 className="text-2xl">What people say</h2>
            {companion.reviews.length === 0 ? (
              <p className="mt-2 text-muted">No reviews yet. Be the first to book {first}.</p>
            ) : (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {companion.reviews.map((r) => (
                  <li key={r.id} className="card p-4">
                    <blockquote className="display-italic text-base leading-snug">&ldquo;{r.comment}&rdquo;</blockquote>
                    <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                      <Avatar name={r.author.name} src={r.author.avatarUrl} size={28} />
                      <span><strong className="text-ink">{r.author.name.split(" ")[0]}</strong> · {formatDate(r.createdAt)} · <span className="text-brand">{"★".repeat(r.rating)}</span></span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          {/* Phone: sticky book bar above the tab bar */}
          <div className="fixed inset-x-0 bottom-[60px] z-30 border-t border-border bg-card/95 px-4 py-2.5 backdrop-blur md:hidden">
            <div className="mx-auto flex max-w-md items-center justify-between gap-3">
              <div>
                <div className="display text-lg leading-none">{formatINR(companion.hourlyRate)}<span className="text-xs text-muted"> / hr</span></div>
                <div className="text-[11px] text-muted">{freeNow ? "Free in the next 2 hrs" : replyLabel(companion.responseMinutes)}</div>
              </div>
              <Link href={`/book/${companion.id}`} className="btn-brand px-6 py-2.5">Book {first}</Link>
            </div>
          </div>
          <div className="ticket border border-marigold/40 p-5 sm:p-6">
            <div className="text-[10px] font-black uppercase tracking-[0.22em] text-muted">Admit one hour with {first}</div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="giant text-5xl">{formatINR(companion.hourlyRate)}</span>
              <span className="text-muted">/ hour</span>
            </div>
            <p className="mt-1 text-xs text-muted">What you&apos;d pay, fees included:</p>
            <ul className="mt-2 grid grid-cols-3 gap-2 text-center">
              {[1, 2, 3].filter((h) => h >= companion.minHours && h <= companion.maxHours).map((h) => (
                <li key={h} className="rounded-xl border border-border bg-background px-2 py-2">
                  <div className="text-[11px] text-muted">{h} hr{h > 1 ? "s" : ""}</div>
                  <div className="text-sm font-bold">{formatINR(quote(companion.hourlyRate, h).total)}</div>
                </li>
              ))}
            </ul>
            <Link href={`/book/${companion.id}`} className="btn-brand mt-4 w-full">Book {first}</Link>
            <p className="mt-2 text-center text-xs text-muted">{freeNow ? `${first} is free in the next 2 hours` : replyLabel(companion.responseMinutes)} · pay after they accept</p>
            <div className="ticket-seam mt-4 pt-3" />
            <ul className="space-y-1.5 text-xs text-muted">
              <li>✔ Free cancellation up to 2 hours before</li>
              <li>✔ Public places only for in-person</li>
              <li>✔ Chats and calls stay inside the app</li>
              <li>✔ {first} keeps the full {formatINR(companion.hourlyRate)}/hr</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
