import { STATUS_LABELS, type BookingStatus } from "@/lib/constants";

const styles: Record<BookingStatus, string> = {
  REQUESTED: "bg-amber-50 text-amber-700 border-amber-200",
  CONFIRMED: "bg-accent-soft text-accent border-accent/30",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CANCELLED: "bg-gray-100 text-gray-600 border-gray-200",
  DECLINED: "bg-rose-50 text-rose-700 border-rose-200",
};

export function StatusBadge({ status }: { status: string }) {
  const s = (status in styles ? status : "REQUESTED") as BookingStatus;
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[s]}`}>
      {STATUS_LABELS[s]}
    </span>
  );
}
