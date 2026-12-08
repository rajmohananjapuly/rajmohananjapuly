import Image from "next/image";
import Link from "next/link";
import type { Category, CompanionProfile, User } from "@prisma/client";
import { Avatar } from "./Avatar";
import { formatINR } from "@/lib/pricing";
import { MODE_ICONS, splitCsv, type Mode } from "@/lib/constants";
import { replyLabel } from "@/lib/availability";

export type CompanionWithRelations = CompanionProfile & {
  user: User;
  categories: { category: Category }[];
  freeNow?: boolean;
  sharedLanguage?: string | null;
};

export function CompanionCard({ companion }: { companion: CompanionWithRelations }) {
  const modes = splitCsv(companion.modes) as Mode[];
  const first = companion.user.name.split(" ")[0];
  return (
    <Link
      href={`/companions/${companion.id}`}
      className="group block overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/10"
    >
      <div className="relative aspect-[4/5]">
        {companion.user.avatarUrl ? (
          <Image
            src={companion.user.avatarUrl}
            alt={companion.user.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-monsoon-soft">
            <Avatar name={companion.user.name} size={96} />
          </div>
        )}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1 sm:left-3 sm:top-3">
          {companion.freeNow && <span className="sticker bg-marigold text-background">● Free now</span>}
          {companion.verified && <span className="sticker bg-background/80 text-ink backdrop-blur">✔ Verified</span>}
        </div>
        {companion.sharedLanguage && (
          <span className="absolute bottom-2 left-2 sticker bg-monsoon text-white sm:bottom-3 sm:left-3">Speaks {companion.sharedLanguage}</span>
        )}
      </div>
      <div className="p-3 sm:p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="display text-lg leading-tight sm:text-xl">{first}</h3>
          <span className="whitespace-nowrap text-sm font-bold">
            {formatINR(companion.hourlyRate)}<span className="text-xs font-medium text-muted">/hr</span>
          </span>
        </div>
        <p className="mt-0.5 line-clamp-1 text-xs text-muted sm:text-sm">{companion.headline}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted sm:text-xs">
          {companion.ratingCount > 0 ? (
            <span className="font-semibold text-ink">★ {companion.ratingAvg.toFixed(1)} <span className="font-normal text-muted">({companion.ratingCount})</span></span>
          ) : (
            <span className="font-semibold text-monsoon">New</span>
          )}
          <span>·</span>
          <span>{replyLabel(companion.responseMinutes)}</span>
          <span className="ml-auto text-sm" title={modes.join(", ")}>{modes.map((m) => MODE_ICONS[m]).join(" ")}</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {companion.categories.slice(0, 2).map(({ category }) => (
            <span key={category.id} className="rounded-full bg-background px-2 py-0.5 text-[11px] font-semibold text-ink">
              {category.emoji} {category.name}
            </span>
          ))}
          <span className="ml-auto text-[11px] text-muted">📍 {companion.city}</span>
        </div>
      </div>
    </Link>
  );
}
