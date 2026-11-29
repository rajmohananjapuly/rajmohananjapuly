import { NextResponse } from "next/server";
import { db } from "@/lib/db";

/** Public listing used by the web app and reusable by a future mobile client. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const category = url.searchParams.get("category") ?? undefined;
  const city = url.searchParams.get("city") ?? undefined;
  const mode = url.searchParams.get("mode") ?? undefined;

  const companions = await db.companionProfile.findMany({
    where: {
      isActive: true,
      ...(city ? { city } : {}),
      ...(mode ? { modes: { contains: mode } } : {}),
      ...(category ? { categories: { some: { category: { slug: category } } } } : {}),
    },
    include: { user: { select: { id: true, name: true, city: true } }, categories: { include: { category: true } } },
    orderBy: [{ ratingAvg: "desc" }, { ratingCount: "desc" }],
  });
  return NextResponse.json({ companions });
}
