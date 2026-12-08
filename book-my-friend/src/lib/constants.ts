export const MODES = ["IN_PERSON", "VIDEO", "VOICE", "CHAT"] as const;
export type Mode = (typeof MODES)[number];

export const MODE_LABELS: Record<Mode, string> = {
  IN_PERSON: "Meet in person",
  VIDEO: "Video call",
  VOICE: "Voice call",
  CHAT: "Text chat",
};

export const MODE_ICONS: Record<Mode, string> = {
  IN_PERSON: "🤝",
  VIDEO: "🎥",
  VOICE: "📞",
  CHAT: "💬",
};

export const BOOKING_STATUSES = [
  "REQUESTED",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "DECLINED",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const STATUS_LABELS: Record<BookingStatus, string> = {
  REQUESTED: "Awaiting confirmation",
  CONFIRMED: "Confirmed",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  DECLINED: "Declined",
};

export const ROLES = ["CUSTOMER", "COMPANION", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const CITIES = [
  "Kochi",
  "Thiruvananthapuram",
  "Bengaluru",
  "Chennai",
  "Mumbai",
  "Delhi",
  "Hyderabad",
  "Pune",
] as const;

export const SESSION_COOKIE = "bmf_session";
export const CITY_COOKIE = "bmf_city";

export function splitCsv(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export const REPORT_REASONS = [
  "Inappropriate or romantic/sexual advances",
  "Did not show up",
  "Asked to meet in a private place",
  "Asked to pay or chat outside the app",
  "Rude, abusive or unsafe behaviour",
  "Fake profile or photos",
  "Something else",
] as const;

export const VERIFICATION_LABELS: Record<string, string> = {
  NONE: "Not submitted",
  PENDING: "Under review",
  VERIFIED: "Verified",
  REJECTED: "Rejected",
};
