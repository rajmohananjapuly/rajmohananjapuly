import { requireAdminPage } from "@/lib/auth";
import { PageHeader } from "@/components/admin/AdminShell";
import { ProfileForm } from "@/components/admin/ProfileForm";
export default async function ProfilePage() {
  const s = await requireAdminPage();
  return (<><PageHeader title="Profile" description="Your account details and password." /><ProfileForm profile={s.profile} email={s.email} /></>);
}
