import Image from "next/image";
import Link from "next/link";
import type { Category } from "@prisma/client";

export function CategoryTile({ category, size = "md" }: { category: Category; size?: "sm" | "md" | "lg" | "fill" }) {
  const aspect = size === "fill" ? "h-full min-h-[200px]" : size === "lg" ? "aspect-[4/5]" : size === "sm" ? "aspect-[4/3]" : "aspect-[5/4]";
  return (
    <Link
      href={`/companions?category=${category.slug}`}
      className={`group relative block overflow-hidden rounded-2xl bg-paper transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/15 ${aspect}`}
    >
      {category.imageUrl ? (
        <Image src={category.imageUrl} alt={category.name} fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
      ) : (
        <div className="grid h-full w-full place-items-center bg-monsoon text-5xl">{category.emoji}</div>
      )}
      <div className="img-overlay absolute inset-0" />
      <div className="absolute inset-x-0 bottom-0 p-3 text-white sm:p-4">
        <div className={`display leading-tight ${size === "fill" ? "text-2xl sm:text-4xl" : "text-base sm:text-lg"}`}>{category.name}</div>
        {size !== "sm" && <div className="mt-0.5 line-clamp-1 text-[11px] text-white/75 sm:text-sm">{category.tagline}</div>}
      </div>
    </Link>
  );
}
