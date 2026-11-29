import Image from "next/image";
import Link from "next/link";
import type { Category, CompanionProfile, User } from "@prisma/client";
import { Avatar } from "./Avatar";
import { formatINR } from "@/lib/pricing";
import { MODE_ICONS, splitCsv, type Mode } from "@/lib/constants";

export type CompanionWithRelations = CompanionProfile & {
  user: User;
  categories: { category: Category }[];
};

export function CompanionCard({ companion }: { companion: CompanionWithRelations }) {
  const modes = splitCsv(companion.modes) as Mode[];
  const first = companion.user.name.split(" ")[0];
  return (
    <Link
      href={`/companions/${companion.id}`}
      className="group relative block overflow-hidden rounded-3xl bg-ink shadow-md transition hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative aspect-[4/5]">
        {companion.user.avatarUrl ? (
          <Image
            src={companion.user.avatarUrl}
            alt={companion.user.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-gradient-to-br from-violet to-brand">
            <Avatar name={companion.user.name} size={96} />
          </div>
        )}
        <div className="img-overlay absolute inset-0" />

        {/* top badges */}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1 sm:left-3 sm:top-3 sm:gap-1.5">
          {companion.verified && <span className="sticker bg-lime text-ink">✔ Verified</span>}
          {companion.ratingCount > 0 && (
            <span className="sticker bg-white/90 text-ink">★ {companion.ratingAvg.toFixed(1)}</span>
          )}
        </div>
        <div className="absolute right-2 top-2 sticker bg-ink/80 text-white backdrop-blur sm:right-3 sm:top-3">
          {formatINR(companion.hourlyRate)}<span className="text-xs font-medium opacity-80">/hr</span>
        </div>

        {/* bottom content */}
        <div className="absolute inset-x-0 bottom-0 p-3 text-white sm:p-4">
          <h3 className="display text-base font-extrabold leading-tight sm:text-xl">{first}</h3>
          <p className="mt-0.5 line-clamp-1 text-xs text-white/80 sm:text-sm">{companion.headline}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {companion.categories.slice(0, 2).map(({ category }) => (
              <span key={category.id} className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold backdrop-blur">
                {category.emoji} {category.name}
              </span>
            ))}
            <span className="ml-auto text-base" title={modes.join(", ")}>
              {modes.map((m) => MODE_ICONS[m]).join(" ")}
            </span>
          </div>
          <div className="mt-2 text-xs text-white/60">📍 {companion.city}</div>
        </div>
      </div>
    </Link>
  );
}
