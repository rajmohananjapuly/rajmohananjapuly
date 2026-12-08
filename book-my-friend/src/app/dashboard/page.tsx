import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { updateBookingStatus } from "@/lib/actions";
import { Avatar } from "@/components/Avatar";
import { StatusBadge } from "@/components/StatusBadge";
import { formatINR } from "@/lib/pricing";
import { formatDateTime, nowMs } from "@/lib/format";
import { MODE_ICONS, MODE_LABELS, type Mode } from "@/lib/constants";

export const metadata = { title: "Companion dashboard" };

type BookingRow = Prisma.BookingGetPayload<{ include: { customer: true; category: true } }>;

function Actions({ b }: { b: BookingRow }) {
  const next: { status: string; label: string; style: string }[] =
    b.status === "REQUESTED"
      ? [
          { status: "CONFIRMED", label: "Accept", style: "btn-primary" },
          { status: "DECLINED", label: "Decline", style: "btn-secondary" },
        ]
      : b.status === "CONFIRMED"
        ? [
            { status: "IN_PROGRESS", label: "Start session", style: "btn-primary" },
            { status: "CANCELLED", label: "Cancel", style: "btn-secondary" },
          ]
        : b.status === "IN_PROGRESS"
          ? [{ status: "COMPLETED", label: "Mark completed", style: "btn-primary" }]
          : [];
  if (next.length === 0) return null;
  return (
    <form action={updateBookingStatus} className="flex gap-2">
      <input type="hidden" name="bookingId" value={b.id} />
      {next.map((n) => (
        <button key={n.status} name="status" value={n.status} className={`${n.style} px-3 py-1.5 text-xs`}>
          {n.label}
        </button>
      ))}
    </form>
  );
}

function Row({ b }: { b: BookingRow }) {
  return (
    <li className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <Avatar name={b.customer.name} src={b.customer.avatarUrl} size={44} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/bookings/${b.id}`} className="font-semibold hover:underline">
            {b.customer.name}
          </Link>
          <StatusBadge status={b.status} />
        </div>
        <div className="text-sm text-muted">
          {b.category.emoji} {b.category.name} · {MODE_ICONS[b.mode as Mode]} {MODE_LABELS[b.mode as Mode]} · {formatDateTime(b.startAt)} ·{" "}
          {b.hours} hr{b.hours > 1 ? "s" : ""}
        </div>
        {b.locationNote && <div className="text-sm text-muted">📍 {b.locationNote}</div>}
        {b.notes && <div className="mt-1 text-sm italic text-muted">“{b.notes}”</div>}
      </div>
      <div className="flex items-center gap-4 sm:flex-col sm:items-end">
        <div className="font-bold">{formatINR(b.subtotal)}</div>
        <Actions b={b} />
      </div>
    </li>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { welcome } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  if (!user.companionProfile) redirect("/become-a-friend");
  const profile = user.companionProfile;

  const bookings = await db.booking.findMany({
    where: { companionId: profile.id },
    include: { customer: true, category: true },
    orderBy: { startAt: "asc" },
  });

  const requests = bookings.filter((b) => b.status === "REQUESTED");
  const upcoming = bookings.filter((b) => ["CONFIRMED", "IN_PROGRESS"].includes(b.status));
  const history = bookings.filter((b) => ["COMPLETED", "CANCELLED", "DECLINED"].includes(b.status)).reverse();
  const earnings = bookings.filter((b) => b.status === "COMPLETED").reduce((s, b) => s + b.subtotal, 0);
  const weekAgo = nowMs() - 7 * 86_400_000;
  const weekEarnings = bookings.filter((b) => b.status === "COMPLETED" && b.updatedAt.getTime() > weekAgo).reduce((s, b) => s + b.subtotal, 0);
  const next = upcoming.find((b) => b.startAt.getTime() > weekAgo + 7 * 86_400_000);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {welcome && (
        <div className="mb-6 rounded-2xl border border-accent/30 bg-accent-soft p-4 text-sm">
          🎉 Your profile is live! People can now find and book you.{" "}
          <Link href={`/companions/${profile.id}`} className="font-semibold text-accent underline">
            See your public profile
          </Link>
          .
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Hi, {user.name.split(" ")[0]} 👋</h1>
          <p className="text-muted">{profile.headline}</p>
        </div>
        <Link href={`/companions/${profile.id}`} className="btn-secondary">
          View public profile
        </Link>
      </div>

      {next && (
        <div className="mt-6 rounded-2xl border border-marigold/40 bg-marigold-soft p-5">
          <div className="eyebrow text-marigold">Next up</div>
          <div className="mt-1 display text-xl">{next.customer.name.split(" ")[0]} · {next.category.emoji} {next.category.name}</div>
          <div className="mt-1 text-sm text-muted">{formatDateTime(next.startAt)} · {next.hours} hr{next.hours > 1 ? "s" : ""} · {MODE_LABELS[next.mode as Mode]}{next.locationNote ? ` · ${next.locationNote}` : ""}</div>
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        {[
          ["Pending requests", String(requests.length)],
          ["Upcoming", String(upcoming.length)],
          ["Earned this week", formatINR(weekEarnings)],
          ["Earned all time", formatINR(earnings)],
        ].map(([k, v]) => (
          <div key={k} className="card p-4">
            <div className="text-xs uppercase tracking-wide text-muted">{k}</div>
            <div className="mt-1 text-2xl font-bold">{v}</div>
          </div>
        ))}
      </div>

      <h2 className="mt-8 mb-3 text-lg font-semibold">New requests</h2>
      {requests.length === 0 ? (
        <p className="card p-6 text-sm text-muted">No new requests right now.</p>
      ) : (
        <ul className="grid gap-3">
          {requests.map((b) => (
            <Row key={b.id} b={b} />
          ))}
        </ul>
      )}

      <h2 className="mt-8 mb-3 text-lg font-semibold">Upcoming</h2>
      {upcoming.length === 0 ? (
        <p className="card p-6 text-sm text-muted">Nothing scheduled yet.</p>
      ) : (
        <ul className="grid gap-3">
          {upcoming.map((b) => (
            <Row key={b.id} b={b} />
          ))}
        </ul>
      )}

      <h2 className="mt-8 mb-3 text-lg font-semibold">History</h2>
      {history.length === 0 ? (
        <p className="card p-6 text-sm text-muted">Completed bookings will appear here.</p>
      ) : (
        <ul className="grid gap-3">
          {history.slice(0, 10).map((b) => (
            <Row key={b.id} b={b} />
          ))}
        </ul>
      )}
    </div>
  );
}
