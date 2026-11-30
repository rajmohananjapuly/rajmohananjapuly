"use server";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/result";

export async function signIn(email: string, password: string): Promise<ActionResult<undefined>> {
  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) return fail(error.message === "Invalid login credentials" ? "Wrong email or password." : error.message);
  return ok(undefined);
}

export async function sendMagicLink(email: string, next = "/admin"): Promise<ActionResult<undefined>> {
  const sb = await supabaseServer();
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const { error } = await sb.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { emailRedirectTo: `${site}/auth/callback?next=${encodeURIComponent(next)}` } });
  if (error) return fail(error.message);
  return ok(undefined, "Check your inbox for a sign-in link.");
}

export async function signOut() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  redirect("/admin/login");
}
