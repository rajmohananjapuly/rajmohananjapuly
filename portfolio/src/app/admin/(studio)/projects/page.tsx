import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { adminListCategories, adminListProjects } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/AdminShell";
import { ProjectsTable } from "@/components/admin/ProjectsTable";

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; category?: string }> }) {
  const sp = await searchParams;
  const [rows, categories] = await Promise.all([adminListProjects(sp), adminListCategories()]);
  const cat = sp.category ? categories.find((c) => c.id === sp.category) : null;
  return (
    <>
      <PageHeader title={cat ? cat.name : "Projects"} description={cat ? `Projects in ${cat.name}. Drag to reorder from the unfiltered list.` : "Drag rows to set the order used on the public site."} actions={<Link href={`/admin/projects/new${cat ? `?category=${cat.id}` : ""}`} className="btn-amber btn-sm"><Plus className="h-4 w-4" />Add new project</Link>} />
      <Suspense><ProjectsTable rows={rows} categories={categories} /></Suspense>
    </>
  );
}
