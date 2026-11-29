"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "./db";
import { getCurrentUser } from "./auth";
import { quote } from "./pricing";
import { MODES, SESSION_COOKIE, splitCsv } from "./constants";

export type ActionState = { error?: string; ok?: boolean } | undefined;

async function setSession(userId: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

// ---------- Auth (demo) ----------

export async function loginAs(formData: FormData) {
  const userId = String(formData.get("userId") ?? "");
  const next = String(formData.get("next") ?? "/");
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) redirect("/login?error=unknown");
  await setSession(user.id);
  redirect(next.startsWith("/") ? next : "/");
}

const signupSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name"),
  email: z.string().trim().email("Enter a valid email"),
  city: z.string().trim().min(2),
  phone: z.string().trim().optional(),
});

export async function signup(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    city: formData.get("city"),
    phone: formData.get("phone") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid details" };

  const existing = await db.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  const user =
    existing ??
    (await db.user.create({
      data: { ...parsed.data, email: parsed.data.email.toLowerCase(), role: "CUSTOMER" },
    }));
  await setSession(user.id);
  const next = String(formData.get("next") ?? "/");
  redirect(next.startsWith("/") ? next : "/");
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/");
}

// ---------- Bookings ----------

const bookingSchema = z.object({
  companionId: z.string().min(1),
  categoryId: z.string().min(1),
  mode: z.enum(MODES),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pick a time"),
  hours: z.coerce.number().int().min(1).max(12),
  locationNote: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export async function createBooking(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) {
    const companionId = String(formData.get("companionId") ?? "");
    redirect(`/login?next=${encodeURIComponent(`/book/${companionId}`)}`);
  }

  const parsed = bookingSchema.safeParse({
    companionId: formData.get("companionId"),
    categoryId: formData.get("categoryId"),
    mode: formData.get("mode"),
    date: formData.get("date"),
    time: formData.get("time"),
    hours: formData.get("hours"),
    locationNote: formData.get("locationNote") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form" };
  const d = parsed.data;

  const companion = await db.companionProfile.findUnique({
    where: { id: d.companionId },
    include: { categories: true },
  });
  if (!companion || !companion.isActive) return { error: "This companion is not available right now." };
  if (companion.userId === user.id) return { error: "You can't book yourself." };
  if (!splitCsv(companion.modes).includes(d.mode)) return { error: "That companion doesn't offer this mode." };
  if (!companion.categories.some((c) => c.categoryId === d.categoryId)) return { error: "Pick one of this companion's categories." };
  if (d.hours < companion.minHours || d.hours > companion.maxHours) {
    return { error: `This companion accepts bookings of ${companion.minHours}–${companion.maxHours} hours.` };
  }
  if (d.mode === "IN_PERSON" && !d.locationNote) return { error: "Tell us where you'd like to meet (a public place)." };

  const startAt = new Date(`${d.date}T${d.time}:00`);
  if (Number.isNaN(startAt.getTime())) return { error: "Invalid date or time" };
  if (startAt.getTime() < Date.now() + 60 * 60 * 1000) return { error: "Bookings need at least 1 hour notice." };

  const endAt = new Date(startAt.getTime() + d.hours * 3600_000);
  const clash = await db.booking.findFirst({
    where: {
      companionId: companion.id,
      status: { in: ["REQUESTED", "CONFIRMED", "IN_PROGRESS"] },
      startAt: { lt: endAt },
    },
  });
  if (clash) {
    const clashEnd = new Date(clash.startAt.getTime() + clash.hours * 3600_000);
    if (clashEnd > startAt) return { error: "That slot overlaps another booking. Try a different time." };
  }

  const q = quote(companion.hourlyRate, d.hours);
  const booking = await db.booking.create({
    data: {
      customerId: user.id,
      companionId: companion.id,
      categoryId: d.categoryId,
      mode: d.mode,
      startAt,
      hours: q.hours,
      locationNote: d.locationNote,
      notes: d.notes,
      subtotal: q.subtotal,
      platformFee: q.platformFee,
      tax: q.tax,
      total: q.total,
    },
  });

  revalidatePath("/bookings");
  redirect(`/bookings/${booking.id}?new=1`);
}

/** Mock payment: marks the booking as paid. Swap for Razorpay/Stripe webhook. */
export async function payBooking(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const id = String(formData.get("bookingId") ?? "");
  const method = String(formData.get("method") ?? "UPI");
  const booking = await db.booking.findUnique({ where: { id } });
  if (!booking || booking.customerId !== user.id) throw new Error("Not allowed");
  if (booking.paymentStatus === "PAID") return;
  await db.booking.update({
    where: { id },
    data: { paymentStatus: "PAID", paymentMethod: method },
  });
  revalidatePath(`/bookings/${id}`);
  revalidatePath("/bookings");
}

export async function cancelBooking(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const id = String(formData.get("bookingId") ?? "");
  const booking = await db.booking.findUnique({ where: { id }, include: { companion: true } });
  if (!booking) throw new Error("Not found");
  const isCustomer = booking.customerId === user.id;
  const isCompanion = booking.companion.userId === user.id;
  if (!isCustomer && !isCompanion) throw new Error("Not allowed");
  if (!["REQUESTED", "CONFIRMED"].includes(booking.status)) return;

  await db.booking.update({
    where: { id },
    data: {
      status: "CANCELLED",
      cancelledBy: isCustomer ? "CUSTOMER" : "COMPANION",
      paymentStatus: booking.paymentStatus === "PAID" ? "REFUNDED" : booking.paymentStatus,
    },
  });
  revalidatePath(`/bookings/${id}`);
  revalidatePath("/bookings");
  revalidatePath("/dashboard");
}

/** Companion-side transitions: confirm, decline, start, complete. */
export async function updateBookingStatus(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const id = String(formData.get("bookingId") ?? "");
  const next = String(formData.get("status") ?? "");
  const booking = await db.booking.findUnique({ where: { id }, include: { companion: true } });
  if (!booking || booking.companion.userId !== user.id) throw new Error("Not allowed");

  const allowed: Record<string, string[]> = {
    REQUESTED: ["CONFIRMED", "DECLINED"],
    CONFIRMED: ["IN_PROGRESS", "CANCELLED"],
    IN_PROGRESS: ["COMPLETED"],
  };
  if (!allowed[booking.status]?.includes(next)) throw new Error("Invalid transition");

  await db.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id },
      data: {
        status: next,
        cancelledBy: next === "CANCELLED" ? "COMPANION" : undefined,
        paymentStatus:
          next === "DECLINED" || next === "CANCELLED"
            ? booking.paymentStatus === "PAID" ? "REFUNDED" : booking.paymentStatus
            : undefined,
      },
    });
    if (next === "COMPLETED") {
      await tx.companionProfile.update({
        where: { id: booking.companionId },
        data: { completedBookings: { increment: 1 } },
      });
    }
  });
  revalidatePath("/dashboard");
  revalidatePath(`/bookings/${id}`);
  revalidatePath("/bookings");
}

// ---------- Reviews ----------

const reviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3, "Say a few words").max(600),
});

export async function submitReview(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const parsed = reviewSchema.safeParse({
    bookingId: formData.get("bookingId"),
    rating: formData.get("rating"),
    comment: formData.get("comment"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your review" };
  const { bookingId, rating, comment } = parsed.data;

  const booking = await db.booking.findUnique({ where: { id: bookingId }, include: { review: true } });
  if (!booking || booking.customerId !== user.id) return { error: "Not allowed" };
  if (booking.status !== "COMPLETED") return { error: "You can review once the booking is completed." };
  if (booking.review) return { error: "You've already reviewed this booking." };

  await db.$transaction(async (tx) => {
    await tx.review.create({
      data: { bookingId, authorId: user.id, companionId: booking.companionId, rating, comment },
    });
    const agg = await tx.review.aggregate({
      where: { companionId: booking.companionId },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await tx.companionProfile.update({
      where: { id: booking.companionId },
      data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count.rating },
    });
  });
  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath(`/companions/${booking.companionId}`);
  return { ok: true };
}

// ---------- Companion onboarding ----------

const profileSchema = z.object({
  headline: z.string().trim().min(10, "Headline should be at least 10 characters").max(80),
  bio: z.string().trim().min(40, "Tell people a bit more about you (40+ characters)").max(1200),
  hourlyRate: z.coerce.number().int().min(99, "Minimum rate is ₹99/hour").max(5000),
  city: z.string().trim().min(2),
  languages: z.string().trim().min(2, "List at least one language"),
  interests: z.string().trim().min(2, "Add a few interests"),
  modes: z.array(z.enum(MODES)).min(1, "Pick at least one way to connect"),
  categoryIds: z.array(z.string().min(1)).min(1, "Pick at least one category"),
  minHours: z.coerce.number().int().min(1).max(12),
  maxHours: z.coerce.number().int().min(1).max(12),
});

export async function createCompanionProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/become-a-friend");
  if (user.companionProfile) redirect("/dashboard");

  const parsed = profileSchema.safeParse({
    headline: formData.get("headline"),
    bio: formData.get("bio"),
    hourlyRate: formData.get("hourlyRate"),
    city: formData.get("city"),
    languages: formData.get("languages"),
    interests: formData.get("interests"),
    modes: formData.getAll("modes"),
    categoryIds: formData.getAll("categoryIds"),
    minHours: formData.get("minHours") ?? 1,
    maxHours: formData.get("maxHours") ?? 6,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" };
  const d = parsed.data;
  if (d.minHours > d.maxHours) return { error: "Minimum hours can't exceed maximum hours." };

  await db.$transaction(async (tx) => {
    await tx.companionProfile.create({
      data: {
        userId: user.id,
        headline: d.headline,
        bio: d.bio,
        hourlyRate: d.hourlyRate,
        city: d.city,
        languages: splitCsv(d.languages).join(","),
        interests: splitCsv(d.interests).join(","),
        modes: d.modes.join(","),
        minHours: d.minHours,
        maxHours: d.maxHours,
        categories: { create: d.categoryIds.map((categoryId) => ({ categoryId })) },
      },
    });
    await tx.user.update({ where: { id: user.id }, data: { role: "COMPANION" } });
  });
  revalidatePath("/companions");
  redirect("/dashboard?welcome=1");
}
