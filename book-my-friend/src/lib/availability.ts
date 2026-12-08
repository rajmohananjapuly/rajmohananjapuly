import type { Booking } from "@prisma/client";

const ACTIVE = ["REQUESTED", "CONFIRMED", "IN_PROGRESS"];
const HOUR = 3600_000;

/** True when the companion has no active booking in the next two hours and usually replies quickly. */
export function isFreeNow(responseMinutes: number, bookings: Pick<Booking, "status" | "startAt" | "hours">[], now = Date.now()) {
  if (responseMinutes > 45) return false;
  const windowEnd = now + 2 * HOUR;
  return !bookings.some((b) => ACTIVE.includes(b.status) && b.startAt.getTime() < windowEnd && b.startAt.getTime() + b.hours * HOUR > now);
}

/** Bookings worth fetching to decide "free now": anything active that could overlap the next 2 hours. */
export function freeNowWindow(now = Date.now()) {
  return { status: { in: ACTIVE }, startAt: { lt: new Date(now + 2 * HOUR), gt: new Date(now - 12 * HOUR) } };
}

export function replyLabel(minutes: number) {
  if (minutes <= 15) return "Replies in minutes";
  if (minutes <= 60) return `Replies in ~${minutes} min`;
  return `Replies in ~${Math.round(minutes / 60)} hr`;
}

/** Mood-first entry points on the home page. Each maps to real filters. */
export const MOODS = [
  { key: "talk", label: "Someone to talk to tonight", emoji: "🌙", href: "/companions?category=listener&mode=VOICE&when=now" },
  { key: "plus-one", label: "A plus-one this weekend", emoji: "🎉", href: "/companions?category=plus-one&mode=IN_PERSON" },
  { key: "advice", label: "Advice on a big decision", emoji: "🧭", href: "/companions?category=mentor&mode=VIDEO" },
  { key: "walk", label: "Company for a walk or chai", emoji: "☕", href: "/companions?category=friend&mode=IN_PERSON" },
  { key: "parent", label: "A parent-like voice", emoji: "🫶", href: "/companions?category=father-figure" },
  { key: "game", label: "A gaming squad for tonight", emoji: "🎮", href: "/companions?category=gaming-buddy&when=now" },
] as const;

/** What a first hour usually looks like, by category. Shown on profiles so nobody has to guess. */
export const FIRST_HOUR: Record<string, string[]> = {
  friend: ["Meet at a café or park you both pick in the app", "First 10 minutes: easy small talk, no pressure", "Walk, eat, browse a bookshop, whatever you said in the notes", "Wrap up on time; book again if it clicked"],
  listener: ["Pick voice, video or in person", "Say what's on your mind, as much or as little as you like", "They listen first, ask gentle questions, never judge", "If it's heavier than a chat, they'll share helpline numbers"],
  "partner-experience": ["Agree the event, dress code and your story beforehand", "They arrive on time, stay by your side, make small talk easy", "Strictly platonic: no touching beyond what you'd do with a friend", "Leave together or separately, your call"],
  "father-figure": ["Tell them what you want: advice, reassurance, or just a chat", "They ask about you first, then share what they've learned", "No lectures. You set the topics", "Book a regular slot if it helps"],
  "mother-figure": ["Choose a café, your place is not allowed, or a voice call", "Expect warmth, questions about whether you've eaten, and good advice", "Share what you're carrying; they've heard it all", "Rebook weekly if you want a standing check-in"],
  sibling: ["Honest, no-filter conversation from someone who's been there", "Vent, plan, or get a reality check", "They'll tell you what friends won't", "Good for breakups, moves and career jumps"],
  grandparent: ["Slow pace, tea, stories and a game if you like", "Ask anything; patience is the point", "Great for homesickness or when family is far", "In person or voice call"],
  mentor: ["Send your CV, idea or question in the booking notes", "First 15 minutes: they understand where you are", "Then concrete advice, practice questions or a plan", "Follow-ups are cheaper when booked as a series"],
  "gaming-buddy": ["Share your gamer tag and the game in the notes", "Squad up online or meet for couch co-op", "Mic on or off, your choice", "Ranked, casual or just vibes"],
  "plus-one": ["Share the event, dress code and who's who", "They turn up on time and handle small talk", "They'll follow your lead on photos and introductions", "Platonic, always"],
  "travel-buddy": ["Pick a day trip or city walk in the notes", "They know the local spots and the local language", "Split costs for food and tickets as you go", "Public places and daylight only for first bookings"],
  "language-partner": ["Pick the language and your level", "Casual conversation, corrections only if you want them", "Topics you choose: work, films, cricket", "Book a weekly slot to actually improve"],
};
