import { format } from "date-fns";

export function formatDateTime(d: Date | string) {
  return format(new Date(d), "EEE, d MMM yyyy · h:mm a");
}

export function formatDate(d: Date | string) {
  return format(new Date(d), "EEE, d MMM yyyy");
}

export function formatTime(d: Date | string) {
  return format(new Date(d), "h:mm a");
}

export function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/** Deterministic pastel colour from a string, used for avatar backgrounds. */
export function hueFor(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

/** Current time, kept out of component bodies so render stays pure for the linter. */
export function nowMs() {
  return Date.now();
}
