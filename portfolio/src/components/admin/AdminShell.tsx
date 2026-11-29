"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, Film, Clapperboard, Image as ImageIcon, Tags, FileText, Users, Settings, User, LogOut, ExternalLink, Menu, X, Sparkles, Home } from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import type { Category } from "@/types/database";

const iconFor = (slug: string) => (slug.includes("ai") ? Sparkles : slug.includes("post") ? Clapperboard : Film);

export function AdminShell({ children, categories, email, name }: { children: React.ReactNode; categories: Pick<Category, "id" | "name" | "slug">[]; email: string; name: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const primary = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/admin/projects", label: "Projects", icon: Film, exact: true },
  ];
  const catLinks = categories.map((c) => ({ href: `/admin/projects?category=${c.id}`, label: c.name, icon: iconFor(c.slug), match: `category=${c.id}` }));
  const secondary = [
    { href: "/admin/media", label: "Media Library", icon: ImageIcon },
    { href: "/admin/categories", label: "Categories", icon: Tags },
    { href: "/admin/homepage", label: "Homepage", icon: Home },
    { href: "/admin/pages", label: "Pages", icon: FileText },
    { href: "/admin/credits", label: "Credits", icon: Users },
    { href: "/admin/settings", label: "Website Settings", icon: Settings },
    { href: "/admin/profile", label: "Profile", icon: User },
  ];
  const isActive = (href: string, exact?: boolean) => (exact ? path === href : path.startsWith(href));
  const NavLink = ({ href, label, icon: Icon, active }: { href: string; label: string; icon: React.ComponentType<{ className?: string }>; active: boolean }) => (
    <Link href={href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] transition ${active ? "bg-ink-3 text-paper" : "text-paper-2 hover:bg-ink-3/60 hover:text-paper"}`}>
      <Icon className="h-4 w-4 opacity-80" />{label}
    </Link>
  );
  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pb-4 pt-5">
        <Link href="/admin" className="display text-[16px] font-bold tracking-tight">Admin Studio</Link>
        <button className="rounded-lg p-1.5 text-paper-3 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-4 w-4" /></button>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3">
        <div className="space-y-0.5">{primary.map((l) => <NavLink key={l.href} {...l} active={isActive(l.href, l.exact) && !path.includes("category=")} />)}</div>
        {catLinks.length > 0 && (
          <div>
            <p className="eyebrow px-3 pb-2">Categories</p>
            <div className="space-y-0.5">{catLinks.map((l) => <NavLink key={l.href} href={l.href} label={l.label} icon={l.icon} active={false} />)}</div>
          </div>
        )}
        <div>
          <p className="eyebrow px-3 pb-2">Studio</p>
          <div className="space-y-0.5">{secondary.map((l) => <NavLink key={l.href} {...l} active={isActive(l.href)} />)}</div>
        </div>
      </nav>
      <div className="border-t border-line p-3">
        <div className="px-3 pb-2"><p className="truncate text-[13px] font-medium">{name}</p><p className="truncate text-[12px] text-paper-3">{email}</p></div>
        <a href="/" target="_blank" rel="noopener" className="flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] text-paper-2 hover:bg-ink-3/60 hover:text-paper"><ExternalLink className="h-4 w-4 opacity-80" />Preview website</a>
        <form action={signOut}><button className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[14px] text-paper-2 hover:bg-ink-3/60 hover:text-paper"><LogOut className="h-4 w-4 opacity-80" />Logout</button></form>
      </div>
    </div>
  );
  return (
    <div className="min-h-screen bg-ink lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="hidden border-r border-line bg-ink-2/60 lg:block lg:h-screen lg:sticky lg:top-0">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-[280px] border-r border-line bg-ink-2">{sidebar}</aside>
        </div>
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-ink/80 px-4 backdrop-blur lg:hidden">
          <button className="rounded-lg p-1.5 text-paper-2" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <span className="display text-[15px] font-bold">Admin Studio</span>
        </header>
        <main className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="display text-[28px] font-bold sm:text-[32px]">{title}</h1>{description && <p className="mt-1 text-[14.5px] text-paper-3">{description}</p>}</div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
