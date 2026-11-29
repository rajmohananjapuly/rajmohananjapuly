import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "@/components/Avatar";
import { StatusBadge } from "@/components/StatusBadge";
import { formatINR } from "@/lib/pricing";
import { formatDateTime } from "@/lib/format";
import { MODE_ICONS, type Mode } from "@/lib/constants";

export const metadata = { title: "My bookings" };

type BookingRow = Prisma.BookingGetPayload<{
  include: { companion: { include: { user: true } }; category: true; review: true };
}>;

const ACTIVE = ["REQUESTED", "CONFIRMED", "IN_PROGRESS"];

function partition(bookings: BookingRow[]) {
  const now = Date.now();
  const upcoming = bookings.filter((b) => ACTIVE.includes(b.status) && b.startAt.getTime() + b.hours * 3600_000 > now);
  const past = bookings.filter((b) => !upcoming.includes(b));
  return { upcoming, past };
}

function BookingList({ items, empty }: { items: BookingRow[]; empty: string }) {
  if (items.length === 0) return <p className="card p-6 text-sm text-muted">{empty}</p>;
  return (
    <ul className="grid gap-3">
      {items.map((b) => (
        <li key={b.id}>
          <Link href={`/bookings/${b.id}`} className="card flex items-center gap-4 p-4 hover:bg-brand-soft/40">
            <Avatar name={b.companion.user.name} src={b.companion.user.avatarUrl} size={48} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{b.companion.user.name}</span>
                <StatusBadge status={b.status} />
              </div>
              <div className="truncate text-sm text-muted">
                {b.category.emoji} {b.category.name} · {MODE_ICONS[b.mode as Mode]} {formatDateTime(b.startAt)} · {b.hours} hr
                {b.hours > 1 ? "s" : ""}
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold">{formatINR(b.total)}</div>
              <div className="text-xs text-muted">
                {b.paymentStatus === "PAID" ? "Paid" : b.paymentStatus === "REFUNDED" ? "Refunded" : "Unpaid"}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function BookingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/bookings");

  const bookings = await db.booking.findMany({
    where: { customerId: user.id },
    include: { companion: { include: { user: true } }, category: true, review: true },
    orderBy: { startAt: "desc" },
  });

  const { upcoming, past } = partition(bookings);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">My bookings</h1>
        <Link href="/companions" className="btn-primary">
          New booking
        </Link>
      </div>

      <h2 className="mt-8 mb-3 text-lg font-semibold">Upcoming</h2>
      <BookingList items={upcoming} empty="No upcoming bookings. Find someone to spend time with!" />

      <h2 className="mt-8 mb-3 text-lg font-semibold">Past</h2>
      <BookingList items={past} empty="Your completed and cancelled bookings will show up here." />
    </div>
  );
}
