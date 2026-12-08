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

/** A companion as a ticket stub: portrait, perforated seam, "admit one hour". */
export function TicketCard({ companion, index = 0 }: { companion: CompanionWithRelations; index?: number }) {
  const modes = splitCsv(companion.modes) as Mode[];
  const first = companion.user.name.split(" ")[0];
  const cat = companion.categories[0]?.category;
  const code = companion.id.slice(-6).toUpperCase();
  return (
    <Link
      href={`/companions/${companion.id}`}
      className={`ticket group block border border-border transition duration-300 hover:-translate-y-1 hover:border-marigold/50 hover:shadow-[0_20px_50px_-20px_rgba(246,196,69,0.35)] rise rise-${Math.min(index % 4, 4)}`}
    >
      <div className="relative aspect-[4/5]">
        {companion.user.avatarUrl ? (
          <Image src={companion.user.avatarUrl} alt={companion.user.name} fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover transition duration-700 group-hover:scale-[1.04]" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-monsoon-soft"><Avatar name={companion.user.name} size={96} /></div>
        )}
        <div className="img-overlay absolute inset-0" />
        <div className="absolute left-3 top-3 flex gap-1.5">
          {companion.freeNow && <span className="sticker flex items-center gap-1.5 bg-marigold text-background"><span className="h-1.5 w-1.5 rounded-full bg-background" /> Free now</span>}
          {companion.verified && <span className="sticker bg-background/70 text-ink backdrop-blur">✔</span>}
        </div>
        <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
          <div className="giant text-[1.9rem] text-white sm:text-[2.2rem]">{first}</div>
          <div className="mt-1 line-clamp-1 text-[11px] text-white/80 sm:text-xs">{companion.headline}</div>
        </div>
      </div>
      <div className="ticket-seam flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
        <div className="min-w-0">
          <div className="text-[9px] font-black uppercase tracking-[0.22em] text-muted">Admit one hour</div>
          <div className="truncate text-[11px] text-muted sm:text-xs">
            {cat ? `${cat.emoji} ${cat.name}` : ""} · {companion.ratingCount ? `★ ${companion.ratingAvg.toFixed(1)}` : "New"} · {replyLabel(companion.responseMinutes).replace("Replies ", "")}
          </div>
        </div>
        <div className="text-right">
          <div className="display text-lg leading-none sm:text-xl">{formatINR(companion.hourlyRate)}</div>
          <div className="text-[9px] uppercase tracking-widest text-muted">per hr</div>
        </div>
      </div>
      <div className="flex items-center justify-between px-3 pb-3 sm:px-4">
        <div className="barcode h-4 w-24" />
        <div className="font-mono text-[10px] tracking-widest text-muted">{code} · {modes.map((m) => MODE_ICONS[m]).join("")}</div>
      </div>
    </Link>
  );
}
