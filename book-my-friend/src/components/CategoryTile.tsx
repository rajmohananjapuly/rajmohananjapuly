import Image from "next/image";
import Link from "next/link";
import type { Category } from "@prisma/client";

export function CategoryTile({ category, size = "md" }: { category: Category; size?: "sm" | "md" | "lg" }) {
  const aspect = size === "lg" ? "aspect-[4/5]" : size === "sm" ? "aspect-[4/3]" : "aspect-square";
  return (
    <Link
      href={`/companions?category=${category.slug}`}
      className={`group relative block overflow-hidden rounded-3xl bg-ink shadow-md transition hover:-translate-y-1 hover:shadow-xl ${aspect}`}
    >
      {category.imageUrl ? (
        <Image
          src={category.imageUrl}
          alt={category.name}
          fill
          sizes="(max-width: 640px) 50vw, 25vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="grid h-full w-full place-items-center bg-gradient-to-br from-violet to-brand text-5xl">{category.emoji}</div>
      )}
      <div className="img-overlay absolute inset-0" />
      <div className="absolute inset-x-0 bottom-0 p-3 text-white sm:p-4">
        <div className="display text-base font-extrabold leading-tight sm:text-lg">
          {category.emoji} {category.name}
        </div>
        {size !== "sm" && <div className="mt-0.5 line-clamp-1 text-xs text-white/75">{category.tagline}</div>}
      </div>
    </Link>
  );
}
