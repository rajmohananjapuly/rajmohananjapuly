import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/** Bookings for the signed-in user (as customer, plus as companion if applicable). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

  const bookings = await db.booking.findMany({
    where: {
      OR: [
        { customerId: user.id },
        ...(user.companionProfile ? [{ companionId: user.companionProfile.id }] : []),
      ],
    },
    include: {
      category: true,
      companion: { include: { user: { select: { id: true, name: true } } } },
      customer: { select: { id: true, name: true } },
    },
    orderBy: { startAt: "desc" },
  });
  return NextResponse.json({ bookings });
}
