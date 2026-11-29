"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import type { Category, Page } from "@/types/database";

export function Nav({ categories, pages, title }: { categories: Category[]; pages: Pick<Page, "slug" | "title">[]; title: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  useEffect(() => { const f = () => setSolid(window.scrollY > 40); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => setOpen(false), [path]);
  const links = [{ href: "/work", label: "Work" }, ...categories.map((c) => ({ href: `/work/${c.slug}`, label: c.name })), ...pages.map((p) => ({ href: `/${p.slug}`, label: p.title }))];
  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ${solid || open ? "border-b border-line bg-ink/80 backdrop-blur-xl" : "bg-transparent"}`}>
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 sm:px-8">
        <Link href="/" className="display text-[16px] font-bold tracking-tight">{title}</Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {links.map((l) => <Link key={l.href} href={l.href} className={`rounded-full px-3.5 py-2 text-[13.5px] transition ${path === l.href ? "text-paper" : "text-paper-2 hover:text-paper"}`}>{l.label}</Link>)}
        </nav>
        <button className="rounded-full border border-line p-2 lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
      </div>
      {open && (
        <nav className="border-t border-line bg-ink px-5 py-4 lg:hidden" aria-label="Primary mobile">
          {links.map((l) => <Link key={l.href} href={l.href} className="block py-2.5 text-[18px] font-medium text-paper-2 hover:text-paper">{l.label}</Link>)}
        </nav>
      )}
    </header>
  );
}
