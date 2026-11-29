import Link from "next/link";
import { Plus, Upload, Home, ExternalLink } from "lucide-react";
import { adminOverview } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/AdminShell";
import { StatusPill } from "@/components/ui";
import { mediaUrl, formatBytes } from "@/lib/media";

export default async function OverviewPage() {
  const { stats, recent, uploads } = await adminOverview();
  const tiles = [
    { k: "Total projects", v: stats.total }, { k: "Published", v: stats.published }, { k: "Drafts", v: stats.draft }, { k: "Featured", v: stats.featured },
  ];
  return (
    <>
      <PageHeader title="Overview" description="Your archive at a glance." actions={
        <>
          <Link href="/admin/projects/new" className="btn-amber btn-sm"><Plus className="h-4 w-4" />Add new project</Link>
          <Link href="/admin/media?upload=1" className="btn-ghost btn-sm"><Upload className="h-4 w-4" />Upload media</Link>
          <Link href="/admin/homepage" className="btn-ghost btn-sm"><Home className="h-4 w-4" />Edit homepage</Link>
          <a href="/" target="_blank" rel="noopener" className="btn-ghost btn-sm"><ExternalLink className="h-4 w-4" />Preview website</a>
        </>
      } />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.k} className="card p-5"><p className="text-[12.5px] font-medium text-paper-3">{t.k}</p><p className="display mt-2 text-[40px] font-bold leading-none tabular-nums">{t.v}</p></div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="card">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5"><h2 className="text-[15px] font-semibold">Recently edited</h2><Link href="/admin/projects" className="text-[13px] text-amber hover:underline">All projects</Link></div>
          {recent.length === 0 ? <p className="px-5 py-8 text-center text-[14px] text-paper-3">No projects yet. Create your first one.</p> : (
            <ul className="divide-y divide-line">
              {recent.map((p) => (
                <li key={p.id}><Link href={`/admin/projects/${p.id}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-ink-3/60">
                  <span className="min-w-0"><span className="block truncate text-[14.5px] font-medium">{p.title}</span><span className="block text-[12.5px] text-paper-3">{p.category?.name ?? "No category"} · {new Date(p.updated_at).toLocaleString()}</span></span>
                  <StatusPill status={p.status} />
                </Link></li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5"><h2 className="text-[15px] font-semibold">Recent uploads</h2><Link href="/admin/media" className="text-[13px] text-amber hover:underline">Media library</Link></div>
          {uploads.length === 0 ? <p className="px-5 py-8 text-center text-[14px] text-paper-3">Nothing uploaded yet.</p> : (
            <ul className="grid grid-cols-4 gap-2 p-4">
              {uploads.map((m) => (
                <li key={m.id} className="group relative aspect-square overflow-hidden rounded-lg bg-ink-3">
                  {m.type === "image" ? <img src={mediaUrl(m, { width: 300 })} alt={m.alt_text ?? ""} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[11px] text-paper-3">{m.type}</div>}
                  <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1.5 py-1 text-[10px] text-paper opacity-0 transition group-hover:opacity-100">{m.file_name} · {formatBytes(m.size_bytes)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
