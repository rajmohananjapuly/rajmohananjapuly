import { STATUS_LABELS, type BookingStatus } from "@/lib/constants";

const styles: Record<BookingStatus, string> = {
  REQUESTED: "bg-marigold-soft text-ink border-marigold",
  CONFIRMED: "bg-monsoon-soft text-monsoon border-monsoon/40",
  IN_PROGRESS: "bg-brand-soft text-brand-dark border-brand/40",
  COMPLETED: "bg-ink text-background border-ink",
  CANCELLED: "bg-background text-muted border-border",
  DECLINED: "bg-rose/10 text-rose border-rose/30",
};

export function StatusBadge({ status }: { status: string }) {
  const s = (status in styles ? status : "REQUESTED") as BookingStatus;
  return <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[s]}`}>{STATUS_LABELS[s]}</span>;
}
