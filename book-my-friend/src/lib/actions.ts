"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "./db";
import { getCurrentUser } from "./auth";
import { PROMOS, quote } from "./pricing";
import { CITIES, CITY_COOKIE, MODES, SESSION_COOKIE, splitCsv } from "./constants";
import { createSessionToken, SESSION_MAX_AGE } from "./session";
import { deliverOtp, issueOtp, parseIdentifier, verifyOtp } from "./otp";
import { storeImage } from "./upload";
import { createOrder, razorpayEnabled, refundPayment, verifyPaymentSignature } from "./razorpay";
import { adminEmails } from "./admin";
import { REPORT_REASONS } from "./constants";

export type ActionState = { error?: string; ok?: boolean } | undefined;

async function setSession(userId: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

function safeNext(value: FormDataEntryValue | null) {
  const next = String(value ?? "/");
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

// ---------- Auth: OTP login ----------

export type OtpState =
  | { step: "identify"; error?: string }
  | { step: "verify"; identifier: string; kind: "phone" | "email"; devCode: string | null; error?: string }
  | { step: "profile"; identifier: string; kind: "phone" | "email"; error?: string }
  | undefined;

/** Step 1: user enters phone or email → we issue and deliver a code. */
export async function requestOtp(_prev: OtpState, formData: FormData): Promise<OtpState> {
  const id = parseIdentifier(String(formData.get("identifier") ?? ""));
  if (!id) return { step: "identify", error: "Enter a valid Indian mobile number or email address." };
  try {
    const code = await issueOtp(id.value);
    const { devCode } = await deliverOtp(id, code);
    return { step: "verify", identifier: id.value, kind: id.kind, devCode };
  } catch (e) {
    return { step: "identify", error: e instanceof Error ? e.message : "Could not send the code. Try again." };
  }
}

/** Step 2: user enters the code. Existing users are logged in; new users go to profile setup. */
export async function verifyOtpAndLogin(_prev: OtpState, formData: FormData): Promise<OtpState> {
  const identifier = String(formData.get("identifier") ?? "");
  const kind = String(formData.get("kind") ?? "") === "email" ? "email" : "phone";
  const code = String(formData.get("code") ?? "");
  if (!/^\d{6}$/.test(code.trim())) return { step: "verify", identifier, kind, devCode: null, error: "Enter the 6-digit code." };

  const result = await verifyOtp(identifier, code);
  if (!result.ok) return { step: "verify", identifier, kind, devCode: null, error: result.error };

  const user = await db.user.findFirst({ where: kind === "email" ? { email: identifier } : { phone: identifier } });
  if (user) {
    if (user.status === "SUSPENDED") redirect("/suspended");
    if (user.role !== "ADMIN" && adminEmails().includes(user.email.toLowerCase())) {
      await db.user.update({ where: { id: user.id }, data: { role: "ADMIN" } });
    }
    await setSession(user.id);
    redirect(safeNext(formData.get("next")));
  }
  return { step: "profile", identifier, kind };
}

const profileSetupSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(60),
  city: z.string().trim().min(2),
});

/**
 * Step 3 (new users only): collect name and city, create the account.
 * The identifier must have a freshly consumed OTP so this can't be called directly.
 */
export async function completeSignup(_prev: OtpState, formData: FormData): Promise<OtpState> {
  const identifier = String(formData.get("identifier") ?? "");
  const kind = String(formData.get("kind") ?? "") === "email" ? "email" : "phone";
  const parsed = profileSetupSchema.safeParse({ name: formData.get("name"), city: formData.get("city") });
  if (!parsed.success) return { step: "profile", identifier, kind, error: parsed.error.issues[0]?.message };

  const recentlyVerified = await db.otpCode.findFirst({
    where: { identifier, consumedAt: { gt: new Date(Date.now() - 15 * 60_000) } },
  });
  if (!recentlyVerified) return { step: "identify", error: "Your verification expired. Please start again." };

  const existing = await db.user.findFirst({ where: kind === "email" ? { email: identifier } : { phone: identifier } });
  const user =
    existing ??
    (await db.user.create({
      data: {
        name: parsed.data.name,
        city: parsed.data.city,
        role: kind === "email" && adminEmails().includes(identifier) ? "ADMIN" : "CUSTOMER",
        email: kind === "email" ? identifier : `${identifier.replace("+", "")}@phone.bookmyfriend.app`,
        phone: kind === "phone" ? identifier : null,
      },
    }));
  await setSession(user.id);
  redirect(safeNext(formData.get("next")));
}

/** Development-only shortcut: log in as a seeded demo account. */
export async function loginAsDemo(formData: FormData) {
  if (process.env.NODE_ENV === "production" && process.env.SHOW_DEMO_LOGIN !== "true") redirect("/login");
  const userId = String(formData.get("userId") ?? "");
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) redirect("/login?error=unknown");
  await setSession(user.id);
  redirect(safeNext(formData.get("next")));
}

/** Remembers the city a person is browsing. */
export async function setCity(city: string) {
  if (!(CITIES as readonly string[]).includes(city)) return;
  const store = await cookies();
  store.set(CITY_COOKIE, city, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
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
  promoCode: z.string().trim().max(20).optional(),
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
    promoCode: formData.get("promoCode") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form" };
  const d = parsed.data;

  let promoCode: string | null = null;
  if (d.promoCode) {
    const code = d.promoCode.toUpperCase();
    const promo = PROMOS[code];
    if (!promo) return { error: "That offer code isn't valid." };
    if (promo.firstBookingOnly) {
      const prior = await db.booking.count({ where: { customerId: user.id, status: { not: "DECLINED" } } });
      if (prior > 0) return { error: `${code} is for your first booking only.` };
    }
    promoCode = code;
  }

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

  const q = quote(companion.hourlyRate, d.hours, promoCode);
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
      discount: q.discount,
      promoCode: q.promoCode,
      total: q.total,
    },
  });

  revalidatePath("/bookings");
  redirect(`/bookings/${booking.id}?new=1`);
}

/** Demo payment, used only while Razorpay keys are not configured. */
export async function payBooking(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (razorpayEnabled()) throw new Error("Demo payments are disabled while Razorpay is configured.");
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

  if (booking.paymentStatus === "PAID" && booking.razorpayPaymentId) await refundPayment(booking.razorpayPaymentId);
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

// ---------- Razorpay ----------

/** Creates (or reuses) a Razorpay order for a confirmed, unpaid booking. */
export async function createPaymentOrder(bookingId: string): Promise<{ orderId: string; amount: number; keyId: string; name: string; email: string; phone: string } | { error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again." };
  if (!razorpayEnabled()) return { error: "Online payments are not configured yet." };
  const booking = await db.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.customerId !== user.id) return { error: "Booking not found." };
  if (booking.status !== "CONFIRMED" || booking.paymentStatus !== "PENDING") return { error: "This booking can't be paid right now." };
  let orderId = booking.razorpayOrderId;
  if (!orderId) {
    orderId = await createOrder(booking.id, booking.total);
    await db.booking.update({ where: { id: booking.id }, data: { razorpayOrderId: orderId } });
  }
  return { orderId, amount: booking.total * 100, keyId: process.env.RAZORPAY_KEY_ID!, name: user.name, email: user.email, phone: user.phone ?? "" };
}

/** Called from the browser after Razorpay Checkout succeeds. */
export async function confirmRazorpayPayment(input: { bookingId: string; orderId: string; paymentId: string; signature: string }): Promise<{ ok: true } | { error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again." };
  const booking = await db.booking.findUnique({ where: { id: input.bookingId } });
  if (!booking || booking.customerId !== user.id) return { error: "Booking not found." };
  if (booking.razorpayOrderId !== input.orderId) return { error: "Order mismatch." };
  if (!verifyPaymentSignature(input.orderId, input.paymentId, input.signature)) return { error: "Payment could not be verified." };
  await db.booking.update({
    where: { id: booking.id },
    data: { paymentStatus: "PAID", paymentMethod: "RAZORPAY", razorpayPaymentId: input.paymentId },
  });
  revalidatePath(`/bookings/${booking.id}`);
  revalidatePath("/bookings");
  return { ok: true };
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

// ---------- Profile ----------

const userProfileSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(60),
  city: z.string().trim().min(2),
  phone: z.string().trim().max(20).optional(),
});

export async function updateMyProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/profile");
  const parsed = userProfileSchema.safeParse({
    name: formData.get("name"),
    city: formData.get("city"),
    phone: formData.get("phone") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" };

  let avatarUrl: string | undefined;
  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    try {
      avatarUrl = await storeImage(photo, "avatars");
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Could not upload the photo." };
    }
  }

  await db.user.update({
    where: { id: user.id },
    data: { ...parsed.data, phone: parsed.data.phone ?? null, ...(avatarUrl ? { avatarUrl } : {}) },
  });
  revalidatePath("/profile");
  revalidatePath("/", "layout");
  return { ok: true };
}

const companionEditSchema = profileSchema.extend({
  isActive: z.coerce.boolean(),
  payoutUpi: z.string().trim().max(80).optional(),
});

export async function updateCompanionProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/profile");
  if (!user.companionProfile) redirect("/become-a-friend");

  const parsed = companionEditSchema.safeParse({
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
    isActive: formData.get("isActive") === "on",
    payoutUpi: formData.get("payoutUpi") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" };
  const d = parsed.data;
  if (d.minHours > d.maxHours) return { error: "Minimum hours can't exceed maximum hours." };

  const id = user.companionProfile.id;
  await db.$transaction(async (tx) => {
    await tx.companionCategory.deleteMany({ where: { companionId: id } });
    await tx.companionProfile.update({
      where: { id },
      data: {
        headline: d.headline,
        bio: d.bio,
        hourlyRate: d.hourlyRate,
        city: d.city,
        languages: splitCsv(d.languages).join(","),
        interests: splitCsv(d.interests).join(","),
        modes: d.modes.join(","),
        minHours: d.minHours,
        maxHours: d.maxHours,
        isActive: d.isActive,
        payoutUpi: d.payoutUpi ?? null,
        categories: { create: d.categoryIds.map((categoryId) => ({ categoryId })) },
      },
    });
  });
  revalidatePath("/profile");
  revalidatePath(`/companions/${id}`);
  revalidatePath("/companions");
  return { ok: true };
}

/** Companion uploads an ID document; an admin reviews it in /admin. */
export async function submitVerification(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user?.companionProfile) redirect("/login?next=/profile");
  const doc = formData.get("document");
  if (!(doc instanceof File) || doc.size === 0) return { error: "Please choose a photo of your ID." };
  let url: string;
  try {
    url = await storeImage(doc, "documents");
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not upload the document." };
  }
  await db.companionProfile.update({
    where: { id: user.companionProfile.id },
    data: { idDocumentUrl: url, verificationStatus: "PENDING" },
  });
  revalidatePath("/profile");
  revalidatePath("/admin");
  return { ok: true };
}

// ---------- Reports ----------

const reportSchema = z.object({
  bookingId: z.string().min(1),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().min(10, "Please describe what happened (10+ characters)").max(2000),
});

export async function fileReport(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const parsed = reportSchema.safeParse({
    bookingId: formData.get("bookingId"),
    reason: formData.get("reason"),
    details: formData.get("details"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" };
  const booking = await db.booking.findUnique({ where: { id: parsed.data.bookingId }, include: { companion: true } });
  if (!booking) return { error: "Booking not found." };
  const isCustomer = booking.customerId === user.id;
  const isCompanion = booking.companion.userId === user.id;
  if (!isCustomer && !isCompanion) return { error: "Not allowed." };
  const targetId = isCustomer ? booking.companion.userId : booking.customerId;
  await db.report.create({
    data: { reporterId: user.id, targetId, bookingId: booking.id, reason: parsed.data.reason, details: parsed.data.details },
  });
  revalidatePath("/admin");
  return { ok: true };
}

// ---------- Admin ----------

async function requireAdminUser() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") throw new Error("Not allowed");
  return user;
}

export async function adminSetVerification(formData: FormData) {
  await requireAdminUser();
  const id = String(formData.get("companionId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!["VERIFIED", "REJECTED"].includes(decision)) throw new Error("Invalid decision");
  await db.companionProfile.update({
    where: { id },
    data: { verificationStatus: decision, verified: decision === "VERIFIED" },
  });
  revalidatePath("/admin");
  revalidatePath(`/companions/${id}`);
}

export async function adminSetUserStatus(formData: FormData) {
  const admin = await requireAdminUser();
  const id = String(formData.get("userId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!["ACTIVE", "SUSPENDED"].includes(status)) throw new Error("Invalid status");
  if (id === admin.id) throw new Error("You can't suspend yourself");
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data: { status } });
    if (status === "SUSPENDED") {
      await tx.companionProfile.updateMany({ where: { userId: id }, data: { isActive: false } });
    }
  });
  revalidatePath("/admin");
  revalidatePath("/companions");
}

export async function adminResolveReport(formData: FormData) {
  await requireAdminUser();
  const id = String(formData.get("reportId") ?? "");
  const resolution = String(formData.get("resolution") ?? "").trim().slice(0, 500);
  await db.report.update({ where: { id }, data: { status: "RESOLVED", resolution: resolution || "Reviewed", resolvedAt: new Date() } });
  revalidatePath("/admin");
}

export async function adminCancelBooking(formData: FormData) {
  await requireAdminUser();
  const id = String(formData.get("bookingId") ?? "");
  const booking = await db.booking.findUnique({ where: { id } });
  if (!booking || !["REQUESTED", "CONFIRMED", "IN_PROGRESS"].includes(booking.status)) return;
  if (booking.paymentStatus === "PAID" && booking.razorpayPaymentId) await refundPayment(booking.razorpayPaymentId);
  await db.booking.update({
    where: { id },
    data: { status: "CANCELLED", cancelledBy: "ADMIN", paymentStatus: booking.paymentStatus === "PAID" ? "REFUNDED" : booking.paymentStatus },
  });
  revalidatePath("/admin");
  revalidatePath(`/bookings/${id}`);
}
