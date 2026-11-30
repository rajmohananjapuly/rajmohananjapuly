import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";

/** Optional webhook: POST /api/revalidate?secret=... to clear all public caches (e.g. after editing data directly in Supabase). */
export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || request.nextUrl.searchParams.get("secret") !== secret) return NextResponse.json({ ok: false }, { status: 401 });
  ["projects", "categories", "pages", "homepage", "settings"].forEach((t) => revalidateTag(t));
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, revalidated: new Date().toISOString() });
}
