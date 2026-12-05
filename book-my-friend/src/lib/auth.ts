import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "./db";
import { SESSION_COOKIE } from "./constants";
import { verifySessionToken } from "./session";

/** Reads the signed session cookie and loads the user. */
export const getCurrentUser = cache(async () => {
  const store = await cookies();
  const id = verifySessionToken(store.get(SESSION_COOKIE)?.value);
  if (!id) return null;
  const user = await db.user.findUnique({
    where: { id },
    include: { companionProfile: true },
  });
  // A suspended account is treated as logged out everywhere except the suspended notice.
  if (user?.status === "SUSPENDED") return null;
  return user;
});

/** Like getCurrentUser but returns suspended users too (for the suspension notice). */
export async function getSessionUserRaw() {
  const store = await cookies();
  const id = verifySessionToken(store.get(SESSION_COOKIE)?.value);
  if (!id) return null;
  return db.user.findUnique({ where: { id }, select: { id: true, name: true, status: true } });
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}
