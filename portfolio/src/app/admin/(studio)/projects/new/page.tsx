import { NewProjectForm } from "@/components/admin/NewProjectForm";
import { adminListCategories } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/AdminShell";

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const sp = await searchParams;
  const categories = await adminListCategories();
  return (
    <>
      <PageHeader title="New project" description="Start with a title. You can fill in everything else in the editor." />
      <NewProjectForm categories={categories} defaultCategory={sp.category} />
    </>
  );
}
