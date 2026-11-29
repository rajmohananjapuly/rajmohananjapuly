import { Suspense } from "react";
import { adminListMedia } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/AdminShell";
import { MediaLibrary } from "@/components/admin/MediaLibrary";

export default async function MediaPage() {
  const media = await adminListMedia({ limit: 500 });
  return (
    <>
      <PageHeader title="Media Library" description="Every image and video on the site. Upload once, reuse anywhere." />
      <Suspense><MediaLibrary initial={media} /></Suspense>
    </>
  );
}
