import { requireAdminPage } from "@/lib/auth";
import { adminListCategories } from "@/lib/data/admin";
import { AdminShell } from "@/components/admin/AdminShell";
import { ToastProvider } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminPage();
  const categories = await adminListCategories();
  return (
    <ToastProvider>
      <AdminShell categories={categories} email={session.email} name={session.profile?.display_name || session.email}>{children}</AdminShell>
    </ToastProvider>
  );
}
