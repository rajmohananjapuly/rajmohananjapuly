"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, Check, Pencil } from "lucide-react";
import { Input, useToast, Spinner, EmptyState } from "@/components/ui";
import { updateCreditRow } from "@/lib/actions/content";

type Row = { id: string; role: string; name: string; project: { id: string; title: string; slug: string; status: string } | null };

export function CreditsTable({ rows }: { rows: Row[] }) {
  const router = useRouter(); const path = usePathname(); const params = useSearchParams(); const toast = useToast();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [editing, setEditing] = useState<Row | null>(null);
  const [pending, start] = useTransition();
  const grouped = rows.reduce<Record<string, Row[]>>((acc, r) => { (acc[r.name] ??= []).push(r); return acc; }, {});
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); const p = new URLSearchParams(); if (q) p.set("q", q); router.push(`${path}?${p}`); }} className="relative mb-4 max-w-md"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-paper-3" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search names or roles, press Enter" className="pl-9" /></form>
      {rows.length === 0 ? <EmptyState title="No credits yet" body="Credits are added inside each project, under Credits & links." /> : (
        <div className="card overflow-hidden">
          {Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b)).map(([name, list]) => (
            <div key={name} className="border-b border-line last:border-0">
              <p className="bg-ink-3/50 px-4 py-2 text-[13px] font-semibold">{name} <span className="font-normal text-paper-3">· {list.length} credit{list.length > 1 ? "s" : ""}</span></p>
              {list.map((r) => (
                <div key={r.id} className="flex items-center gap-3 px-4 py-2.5 text-[13.5px]">
                  {editing?.id === r.id ? (
                    <>
                      <Input value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} className="w-48 py-1.5" />
                      <Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="w-56 py-1.5" />
                      <button className="btn-primary btn-sm" disabled={pending} onClick={() => start(async () => { const res = await updateCreditRow(r.id, editing); if (res.ok) { toast({ kind: "ok", text: "Saved" }); setEditing(null); router.refresh(); } else toast({ kind: "error", text: res.error }); })}>{pending ? <Spinner /> : <Check className="h-4 w-4" />}</button>
                      <button className="btn-ghost btn-sm" onClick={() => setEditing(null)}>Cancel</button>
                    </>
                  ) : (
                    <>
                      <span className="w-48 truncate text-paper-2">{r.role}</span>
                      <span className="min-w-0 flex-1 truncate">{r.project ? <Link href={`/admin/projects/${r.project.id}`} className="hover:text-amber">{r.project.title}</Link> : <span className="text-paper-3">Unknown project</span>}</span>
                      <button className="rounded-md p-1.5 text-paper-3 hover:text-paper" onClick={() => setEditing(r)} aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                    </>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
