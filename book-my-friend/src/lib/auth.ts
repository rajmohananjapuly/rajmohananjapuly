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
