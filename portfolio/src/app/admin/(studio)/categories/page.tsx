import { adminListCategories } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/AdminShell";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
export default async function CategoriesPage() {
  const categories = await adminListCategories();
  return (<><PageHeader title="Categories" description="Drag to set the order used in navigation and on the homepage." /><CategoriesManager initial={categories} /></>);
}
