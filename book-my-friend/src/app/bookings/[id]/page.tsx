import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "@/components/Avatar";
import { StatusBadge } from "@/components/StatusBadge";
import { PriceBreakdown } from "@/components/PriceBreakdown";
import { cancelBooking, payBooking } from "@/lib/actions";
import { formatDateTime } from "@/lib/format";
import { MODE_ICONS, MODE_LABELS, type Mode } from "@/lib/constants";
import { ReviewForm } from "./ReviewForm";
import { BookingStepper } from "@/components/BookingStepper";
import { ReportForm } from "./ReportForm";
import { RazorpayPay } from "./RazorpayPay";
import { razorpayEnabled } from "@/lib/razorpay";

export const metadata = { title: "Booking" };

export default async function BookingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { id } = await params;
  const { new: isNew } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/bookings/${id}`)}`);

  const booking = await db.booking.findUnique({
    where: { id },
    include: { companion: { include: { user: true } }, customer: true, category: true, review: true },
  });
  if (!booking) notFound();
  const isCustomer = booking.customerId === user.id;
  const isCompanion = booking.companion.userId === user.id;
  if (!isCustomer && !isCompanion) notFound();

  const other = isCustomer ? booking.companion.user : booking.customer;
  const canCancel = ["REQUESTED", "CONFIRMED"].includes(booking.status);
  const canPay = isCustomer && booking.status === "CONFIRMED" && booking.paymentStatus === "PENDING";
  const canReview = isCustomer && booking.status === "COMPLETED" && !booking.review;
  const q = { hours: booking.hours, hourlyRate: booking.companion.hourlyRate, subtotal: booking.subtotal, platformFee: booking.platformFee, tax: booking.tax, discount: booking.discount, promoCode: booking.promoCode, total: booking.total };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href={isCustomer ? "/bookings" : "/dashboard"} className="text-sm text-muted hover:text-foreground">
        ← {isCustomer ? "My bookings" : "My requests"}
      </Link>

      {isNew && (
        <div className="mt-4 rounded-2xl border border-accent/30 bg-accent-soft p-4 text-sm">
          🎉 Request sent! {booking.companion.user.name.split(" ")[0]} usually replies within ~{booking.companion.responseMinutes} minutes. You&apos;ll pay once they confirm.
        </div>
      )}

      <div className="card mt-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar name={other.name} src={other.avatarUrl} size={64} />
            <div>
              <div className="text-xs uppercase tracking-wide text-muted">{isCustomer ? "Your companion" : "Booked by"}</div>
              <h1 className="text-2xl">{other.name}</h1>
              {isCustomer && (
                <Link href={`/companions/${booking.companionId}`} className="text-sm text-brand hover:underline">View profile</Link>
              )}
            </div>
          </div>
          <StatusBadge status={booking.status} />
        </div>

        <div className="mt-5 rounded-xl border border-border bg-background p-3">
          <BookingStepper booking={booking} />
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Type</dt>
            <dd className="font-medium">{booking.category.emoji} {booking.category.name}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">Mode</dt>
            <dd className="font-medium">{MODE_ICONS[booking.mode as Mode]} {MODE_LABELS[booking.mode as Mode]}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted">When</dt>
            <dd className="font-medium">{formatDateTime(booking.startAt)} · {booking.hours} hr{booking.hours > 1 ? "s" : ""}</dd>
          </div>
          {booking.locationNote && (
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Where</dt>
              <dd className="font-medium">📍 {booking.locationNote}</dd>
            </div>
          )}
          {booking.notes && (
            <div className="sm:col-span-2">
              <dt className="text-xs uppercase tracking-wide text-muted">Notes</dt>
              <dd className="whitespace-pre-line">{booking.notes}</dd>
            </div>
          )}
        </dl>

        <div className="mt-6 border-t border-border pt-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">Payment</h2>
            <span className="text-sm text-muted">
              {booking.paymentStatus === "PAID" ? `Paid via ${booking.paymentMethod}` : booking.paymentStatus === "REFUNDED" ? "Refunded" : "Not paid yet"}
            </span>
          </div>
          <PriceBreakdown q={q} />
        </div>

        {canPay && razorpayEnabled() && <RazorpayPay bookingId={booking.id} total={booking.total} />}

        {canPay && !razorpayEnabled() && (
          <form action={payBooking} className="mt-5 rounded-xl border border-brand/30 bg-brand-soft p-4">
            <input type="hidden" name="bookingId" value={booking.id} />
            <div className="font-semibold">Confirmed! Complete your payment to lock in the slot.</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {["UPI", "CARD", "WALLET"].map((m) => (
                <button key={m} name="method" value={m} className="btn-primary">
                  Pay {m === "UPI" ? "with UPI" : m === "CARD" ? "by card" : "from wallet"}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Demo payment: no real money moves. Hook up Razorpay or Stripe here.</p>
          </form>
        )}

        {canReview && (
          <div className="mt-5">
            <ReviewForm bookingId={booking.id} companionName={booking.companion.user.name} />
          </div>
        )}

        {booking.review && (
          <div className="mt-5 rounded-xl border border-border p-4">
            <div className="text-sm font-semibold">Your review · <span className="text-amber-500">{"★".repeat(booking.review.rating)}</span></div>
            <p className="mt-1 text-sm">{booking.review.comment}</p>
          </div>
        )}

        {["CONFIRMED", "IN_PROGRESS", "COMPLETED"].includes(booking.status) && (
          <div className="mt-6 border-t border-border pt-4">
            <ReportForm bookingId={booking.id} otherName={other.name} />
          </div>
        )}

        {canCancel && (
          <form action={cancelBooking} className="mt-6 flex items-center justify-between border-t border-border pt-4 text-sm">
            <input type="hidden" name="bookingId" value={booking.id} />
            <span className="text-muted">Plans changed? Free cancellation up to 2 hours before.</span>
            <button className="btn-secondary text-rose-700">Cancel booking</button>
          </form>
        )}
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-card p-4 text-sm text-muted">
        🛡 <strong className="text-foreground">Stay safe.</strong> Meet in public places, keep chats inside the app, and use the SOS button in the mobile app if you ever feel uncomfortable. <Link href="/safety" className="text-brand underline">Read our safety rules</Link>.
      </div>
    </div>
  );
}
