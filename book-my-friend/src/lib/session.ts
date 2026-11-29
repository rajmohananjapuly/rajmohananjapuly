import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed session cookie: `<userId>.<issuedAt>.<hmac>`.
 * Signing stops anyone from forging a cookie with someone else's user id.
 */
const SECRET = process.env.AUTH_SECRET ?? "dev-only-change-me-in-production";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function sign(payload: string) {
  return createHmac("sha256", SECRET).update(payload).digest("base64url");
}

export function createSessionToken(userId: string) {
  const payload = `${userId}.${Math.floor(Date.now() / 1000)}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, issuedAt, sig] = parts;
  const expected = sign(`${userId}.${issuedAt}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Number(issuedAt) + MAX_AGE_SECONDS < Date.now() / 1000) return null;
  return userId;
}

export const SESSION_MAX_AGE = MAX_AGE_SECONDS;
