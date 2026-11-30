"use client";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { EyeOff, Pencil } from "lucide-react";
import { useToast } from "@/components/ui";
import { SortableList } from "@/components/ui/Sortable";
import { reorderPages } from "@/lib/actions/content";
import type { Page } from "@/types/database";

export function PagesList({ initial }: { initial: Page[] }) {
  const toast = useToast(); const [items, setItems] = useState(initial); const [, start] = useTransition();
  useEffect(() => setItems(initial), [initial]);
  return (
    <div className="card overflow-hidden">
      <SortableList items={items} onReorder={(n) => { setItems(n); start(async () => { const r = await reorderPages(n.map((i) => i.id)); if (!r.ok) toast({ kind: "error", text: r.error }); }); }} render={(p, handle) => (
        <div className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0">{handle}
          <div className="min-w-0 flex-1"><p className="truncate text-[14.5px] font-medium">{p.title}{!p.is_published && <EyeOff className="ml-2 inline h-3.5 w-3.5 text-paper-3" />}</p><p className="truncate text-[12.5px] text-paper-3">/{p.slug} · updated {new Date(p.updated_at).toLocaleDateString()}{!p.show_in_nav && " · hidden from nav"}</p></div>
          <Link href={`/admin/pages/${p.slug}`} className="btn-ghost btn-sm"><Pencil className="h-4 w-4" />Edit</Link>
        </div>
      )} />
    </div>
  );
}
