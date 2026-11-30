import { notFound } from "next/navigation";
import { adminGetPage } from "@/lib/data/admin";
import { PageEditor } from "@/components/admin/PageEditor";
export default async function EditPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "new") return <PageEditor page={null} />;
  const page = await adminGetPage(slug);
  if (!page) notFound();
  return <PageEditor key={page.id} page={page} />;
}
