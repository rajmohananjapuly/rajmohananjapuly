import Link from "next/link";
import { notFound } from "next/navigation";
import { adminGetProject } from "@/lib/data/admin";
import { ProjectView } from "@/components/public/ProjectView";

/** Admin-only preview of a project in any status, rendered with the public viewer. */
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await adminGetProject(id);
  if (!project) notFound();
  return (
    <div className="-mx-4 -my-6 sm:-mx-6 lg:-mx-8 lg:-my-8">
      <div className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-amber/30 bg-amber/10 px-4 py-2 text-[13px] backdrop-blur">
        <span><strong>Preview</strong> · {project.status === "published" ? "This project is live." : `This project is ${project.status} and not visible to visitors.`}</span>
        <Link href={`/admin/projects/${project.id}`} className="btn-ghost btn-sm">Back to editor</Link>
      </div>
      <ProjectView project={project} neighbours={{ prev: null, next: null }} preview />
    </div>
  );
}
