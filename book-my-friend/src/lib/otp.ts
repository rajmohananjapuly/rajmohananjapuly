import { createHash, randomInt } from "node:crypto";
import { db } from "./db";

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_SECONDS = 30;

export type Identifier = { kind: "phone" | "email"; value: string };

/** Accepts an Indian mobile number or an email and normalizes it. */
export function parseIdentifier(raw: string): Identifier | null {
  const s = raw.trim();
  if (!s) return null;
  if (s.includes("@")) {
    const email = s.toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? { kind: "email", value: email } : null;
  }
  const digits = s.replace(/[\s\-()]/g, "").replace(/^\+/, "");
  const national = digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits.startsWith("0") && digits.length === 11 ? digits.slice(1) : digits;
  if (/^[6-9]\d{9}$/.test(national)) return { kind: "phone", value: `+91${national}` };
  return null;
}

function hash(code: string, identifier: string) {
  return createHash("sha256").update(`${identifier}:${code}`).digest("hex");
}

/** Creates a 6-digit code, stores its hash, and returns the plain code for delivery. */
export async function issueOtp(identifier: string) {
  const recent = await db.otpCode.findFirst({
    where: { identifier, consumedAt: null, createdAt: { gt: new Date(Date.now() - OTP_RESEND_SECONDS * 1000) } },
  });
  if (recent) throw new Error(`Please wait ${OTP_RESEND_SECONDS} seconds before requesting another code.`);

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.otpCode.create({
    data: { identifier, codeHash: hash(code, identifier), expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60_000) },
  });
  return code;
}

export async function verifyOtp(identifier: string, code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const otp = await db.otpCode.findFirst({
    where: { identifier, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!otp) return { ok: false, error: "No code was requested. Please request a new one." };
  if (otp.expiresAt < new Date()) return { ok: false, error: "That code has expired. Please request a new one." };
  if (otp.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, error: "Too many attempts. Please request a new code." };

  if (otp.codeHash !== hash(code.trim(), identifier)) {
    await db.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    return { ok: false, error: `Incorrect code. ${OTP_MAX_ATTEMPTS - otp.attempts - 1} attempts left.` };
  }
  await db.otpCode.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });
  return { ok: true };
}

/**
 * Delivery. In development (no provider configured) the code is returned so the
 * UI can show it. In production, wire an SMS provider (MSG91, Twilio) and an email
 * provider (Resend, SES) here and return `null`.
 */
export async function deliverOtp(id: Identifier, code: string): Promise<{ devCode: string | null }> {
  const smsProvider = process.env.OTP_SMS_PROVIDER;
  const emailProvider = process.env.OTP_EMAIL_PROVIDER;
  const configured = id.kind === "phone" ? !!smsProvider : !!emailProvider;

  if (!configured) {
    console.log(`[otp] ${id.kind} ${id.value} → code ${code}`);
    // OTP_SHOW_CODE=true lets a test deployment show the code on screen before an SMS provider is wired up.
    const show = process.env.NODE_ENV !== "production" || process.env.OTP_SHOW_CODE === "true";
    return { devCode: show ? code : null };
  }

  // TODO: implement providers. Example shape:
  // if (id.kind === "phone" && smsProvider === "msg91") await sendViaMsg91(id.value, code);
  // if (id.kind === "email" && emailProvider === "resend") await sendViaResend(id.value, code);
  throw new Error(`OTP provider "${id.kind === "phone" ? smsProvider : emailProvider}" is not implemented yet.`);
}
