"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Adds .in to .rv elements as they enter the viewport. Elements already on screen are revealed immediately. */
export function RevealObserver() {
  const path = usePathname();
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".rv"));
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => { if (e.getBoundingClientRect().top < window.innerHeight) e.classList.add("in"); else io.observe(e); });
    return () => io.disconnect();
  }, [path]);
  return null;
}
