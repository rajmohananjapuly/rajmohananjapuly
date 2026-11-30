import { Suspense } from "react";
import { adminListCredits } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/AdminShell";
import { CreditsTable } from "@/components/admin/CreditsTable";
export default async function CreditsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const rows = await adminListCredits(q);
  return (<><PageHeader title="Credits" description="Everyone credited across your projects. Edit a name or role here and it updates on that project." /><Suspense><CreditsTable rows={rows} /></Suspense></>);
}
