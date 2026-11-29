import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "./db";
import { SESSION_COOKIE } from "./constants";

/**
 * Demo session: the cookie simply stores the user id.
 * Replace with a real auth provider (OTP / OAuth) before launch.
 */
export const getCurrentUser = cache(async () => {
  const store = await cookies();
  const id = store.get(SESSION_COOKIE)?.value;
  if (!id) return null;
  return db.user.findUnique({
    where: { id },
    include: { companionProfile: true },
  });
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}
