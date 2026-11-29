import Link from "next/link";
import { Plus } from "lucide-react";
import { adminListPages } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/AdminShell";
import { PagesList } from "@/components/admin/PagesList";
export default async function PagesAdmin() {
  const pages = await adminListPages();
  return (<><PageHeader title="Pages" description="About, Experience, Creative Philosophy, Contact, Privacy and any page you add. Drag to order the navigation." actions={<Link href="/admin/pages/new" className="btn-amber btn-sm"><Plus className="h-4 w-4" />New page</Link>} /><PagesList initial={pages} /></>);
}
