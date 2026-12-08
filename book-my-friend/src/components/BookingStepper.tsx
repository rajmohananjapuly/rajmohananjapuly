import type { Booking, Review } from "@prisma/client";

type Props = { booking: Booking & { review: Review | null } };

/** Where a booking is in its life, at a glance. */
export function BookingStepper({ booking }: Props) {
  const terminal = ["CANCELLED", "DECLINED"].includes(booking.status);
  const steps = [
    { key: "requested", label: "Requested", done: true },
    { key: "accepted", label: "Accepted", done: ["CONFIRMED", "IN_PROGRESS", "COMPLETED"].includes(booking.status) },
    { key: "paid", label: "Paid", done: booking.paymentStatus === "PAID" || booking.paymentStatus === "REFUNDED" },
    { key: "met", label: "Met", done: booking.status === "COMPLETED" },
    { key: "reviewed", label: "Reviewed", done: !!booking.review },
  ];
  const current = steps.findIndex((s) => !s.done);
  return (
    <ol className="flex items-center gap-1 text-[11px] font-semibold sm:text-xs">
      {steps.map((s, i) => {
        const state = terminal ? "off" : s.done ? "done" : i === current ? "now" : "todo";
        return (
          <li key={s.key} className="flex flex-1 items-center gap-1 last:flex-none">
            <span className="flex items-center gap-1.5">
              <span
                className={`grid h-5 w-5 place-items-center rounded-full border text-[10px] ${
                  state === "done" ? "border-monsoon bg-monsoon text-white" : state === "now" ? "border-brand bg-brand text-white" : "border-border bg-card text-muted"
                }`}
              >
                {state === "done" ? "✓" : i + 1}
              </span>
              <span className={state === "todo" || state === "off" ? "text-muted" : "text-ink"}>{s.label}</span>
            </span>
            {i < steps.length - 1 && <span className={`mx-1 h-px flex-1 ${s.done && !terminal ? "bg-monsoon" : "bg-border"}`} />}
          </li>
        );
      })}
      {terminal && <li className="ml-2 sticker bg-rose/10 text-rose">{booking.status === "DECLINED" ? "Declined" : "Cancelled"}</li>}
    </ol>
  );
}
