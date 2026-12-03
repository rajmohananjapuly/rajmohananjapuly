"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import gsap from "gsap";

const Tesseract = dynamic(() => import("./Tesseract"), { ssr: false });

/** Cinematic opening: the title letters rise in, the tesseract fades up, and a light sweep settles. */
export function HeroIntro({ title, opening, intro, media }: { title: string; opening: string | null; intro: string | null; media: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.set(".hero-up", { y: 36, opacity: 0 });
      gsap.set(".hero-3d", { opacity: 0, scale: 0.92 });
      gsap.timeline({ defaults: { ease: "expo.out" } })
        .to(".hero-3d", { opacity: 1, scale: 1, duration: 1.8 }, 0)
        .to(".hero-up", { y: 0, opacity: 1, duration: 1.4, stagger: 0.12 }, 0.2);
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={root} className="relative isolate flex min-h-[100svh] items-end overflow-hidden px-5 pb-16 pt-28 sm:px-8 sm:pb-24">
      {media}
      <div className="hero-3d pointer-events-none absolute inset-0 -z-10"><Tesseract className="absolute right-[-10%] top-1/2 h-[80vmin] w-[80vmin] -translate-y-1/2 opacity-80 sm:right-[4%]" /></div>
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(70%_60%_at_80%_40%,rgba(242,169,59,0.14),transparent_60%),radial-gradient(60%_50%_at_10%_90%,rgba(98,199,217,0.12),transparent_60%)]" />
      <div className="mx-auto w-full max-w-[1400px]">
        <p className="hero-up eyebrow mb-5">AI Director · Producer · Head of Post · Mumbai</p>
        <h1 className="hero-up display text-[clamp(44px,9vw,128px)] font-bold leading-[0.95] text-paper">{title}</h1>
        {opening && <p className="hero-up display mt-5 max-w-[22ch] text-[clamp(20px,3vw,40px)] font-semibold leading-tight text-paper-2">{opening}</p>}
        {intro && <p className="hero-up mt-6 max-w-[62ch] text-[clamp(16px,1.4vw,19px)] leading-relaxed text-paper-2">{intro}</p>}
      </div>
    </section>
  );
}
