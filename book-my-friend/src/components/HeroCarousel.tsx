"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

export type HeroSlide = {
  id: string;
  name: string;
  first: string;
  headline: string;
  avatarUrl: string;
  city: string;
  rate: number;
  category: string;
  freeTonight: boolean;
  rating: string;
};

export function HeroCarousel({ slides, city }: { slides: HeroSlide[]; city: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 5200);
    return () => clearInterval(t);
  }, [slides.length]);
  if (slides.length === 0) return null;
  const s = slides[i];

  return (
    <section className="relative -mt-16 min-h-[92svh] overflow-hidden bg-paper md:min-h-[88vh]">
      {slides.map((sl, n) => (
        <div key={sl.id} className={`absolute inset-0 transition-opacity duration-1000 ${n === i ? "opacity-100" : "opacity-0"}`} aria-hidden={n !== i}>
          <Image src={sl.avatarUrl} alt="" fill priority={n === 0} sizes="100vw" className="object-cover object-[50%_18%] md:object-[72%_18%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/10" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-background/20 to-transparent" />
        </div>
      ))}

      <div className="relative mx-auto flex min-h-[92svh] max-w-6xl flex-col justify-end px-4 pb-24 pt-28 md:min-h-[88vh] md:pb-16">
        <div className="mb-auto flex items-center gap-2 text-xs font-semibold text-ink/80">
          <span className="live-dot" />
          Tonight in {city}
        </div>

        <div key={s.id} className="fadein max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="stamp">{s.freeTonight ? "Free tonight" : "Replies fast"}</span>
            <span className="text-xs font-semibold text-ink/70">{s.category} · {s.city} · {s.rating}</span>
          </div>
          <h1 className="giant mt-3 text-[18vw] text-ink sm:text-[7.5rem] lg:text-[9rem]">{s.first}</h1>
          <p className="display-italic mt-2 max-w-xl text-xl text-ink/85 sm:text-2xl">{s.headline}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href={`/book/${s.id}`} className="btn-brand px-6 py-3.5 text-base">
              Book an hour · ₹{s.rate}
            </Link>
            <Link href={`/companions/${s.id}`} className="btn-secondary px-5 py-3.5">Meet {s.first}</Link>
          </div>
        </div>

        <div className="mt-8 flex items-center gap-2">
          {slides.map((sl, n) => (
            <button
              key={sl.id}
              onClick={() => setI(n)}
              aria-label={`Show ${sl.first}`}
              className={`h-1 rounded-full transition-all ${n === i ? "w-10 bg-marigold" : "w-4 bg-ink/30 hover:bg-ink/60"}`}
            />
          ))}
          <span className="ml-3 text-[11px] font-semibold uppercase tracking-widest text-muted">{i + 1} / {slides.length}</span>
        </div>
      </div>
    </section>
  );
}
