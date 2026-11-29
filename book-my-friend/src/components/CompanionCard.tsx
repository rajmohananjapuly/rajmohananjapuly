import Link from "next/link";
import type { Category, CompanionProfile, User } from "@prisma/client";
import { Avatar } from "./Avatar";
import { RatingStars } from "./RatingStars";
import { formatINR } from "@/lib/pricing";
import { MODE_ICONS, splitCsv, type Mode } from "@/lib/constants";

export type CompanionWithRelations = CompanionProfile & {
  user: User;
  categories: { category: Category }[];
};

export function CompanionCard({ companion }: { companion: CompanionWithRelations }) {
  const modes = splitCsv(companion.modes) as Mode[];
  return (
    <Link href={`/companions/${companion.id}`} className="card group flex flex-col gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start gap-3">
        <Avatar name={companion.user.name} size={56} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-semibold">{companion.user.name}</h3>
            {companion.verified && (
              <span title="ID verified" className="text-accent">✔</span>
            )}
          </div>
          <p className="truncate text-sm text-muted">{companion.headline}</p>
          <div className="mt-1 flex items-center gap-2 text-xs text-muted">
            <RatingStars value={companion.ratingAvg} count={companion.ratingCount} />
            <span>·</span>
            <span>{companion.city}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {companion.categories.slice(0, 3).map(({ category }) => (
          <span key={category.id} className="chip">
            {category.emoji} {category.name}
          </span>
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
        <div className="flex gap-1 text-base" title={modes.join(", ")}>
          {modes.map((m) => (
            <span key={m}>{MODE_ICONS[m]}</span>
          ))}
        </div>
        <div className="text-right">
          <span className="text-lg font-bold">{formatINR(companion.hourlyRate)}</span>
          <span className="text-xs text-muted"> / hour</span>
        </div>
      </div>
    </Link>
  );
}
