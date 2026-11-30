import { redirect } from "next/navigation";
import { cache } from "react";
import { supabaseServer } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export class AuthError extends Error {}

/** Current user + profile, memoised per request. */
export const getSessionProfile = cache(async (): Promise<{ userId: string; email: string; profile: Profile | null } | null> => {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { userId: user.id, email: user.email ?? "", profile: (profile as Profile | null) ?? null };
});

/** For server components under /admin: redirects when not an admin. */
export async function requireAdminPage() {
  const session = await getSessionProfile();
  if (!session) redirect("/admin/login");
  if (session.profile?.role !== "admin") redirect("/admin/not-authorized");
  return session;
}

/** For server actions: throws when not an admin. RLS is the second line of defence. */
export async function requireAdmin() {
  const session = await getSessionProfile();
  if (!session || session.profile?.role !== "admin") throw new AuthError("You must be signed in as an administrator.");
  return session;
}
