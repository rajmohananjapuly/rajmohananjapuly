import { notFound } from "next/navigation";
import { adminGetProject, adminListCategories } from "@/lib/data/admin";
import { ProjectEditor } from "@/components/admin/ProjectEditor";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [project, categories] = await Promise.all([adminGetProject(id), adminListCategories()]);
  if (!project) notFound();
  return <ProjectEditor key={project.id} project={project} categories={categories} />;
}
