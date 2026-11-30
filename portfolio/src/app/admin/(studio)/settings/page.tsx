import { adminGetSettings } from "@/lib/data/admin";
import { supabaseServer } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/AdminShell";
import { SettingsForm } from "@/components/admin/SettingsForm";
import type { MediaAsset } from "@/types/database";
export default async function SettingsPage() {
  const settings = await adminGetSettings();
  let og: MediaAsset | null = null;
  if (settings?.default_og_media_id) { const sb = await supabaseServer(); const { data } = await sb.from("media_assets").select("*").eq("id", settings.default_og_media_id).maybeSingle(); og = (data as MediaAsset | null) ?? null; }
  return (<><PageHeader title="Website Settings" description="Identity, contact details, social links and SEO defaults." /><SettingsForm settings={settings} og={og} /></>);
}
