import { adminGetHomepage, adminListCategories, adminListProjects } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/AdminShell";
import { HomepageEditor } from "@/components/admin/HomepageEditor";
export default async function HomepageAdmin() {
  const [{ draft, published }, projects, categories] = await Promise.all([adminGetHomepage(), adminListProjects(), adminListCategories()]);
  return (<><PageHeader title="Homepage" description="Edit the opening, choose featured projects and categories, preview, then publish." /><HomepageEditor draft={draft} published={published} projects={projects} categories={categories} /></>);
}
