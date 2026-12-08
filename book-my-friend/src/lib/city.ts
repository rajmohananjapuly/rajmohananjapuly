import { cookies } from "next/headers";
import { CITIES, CITY_COOKIE } from "./constants";
import { getCurrentUser } from "./auth";

/** The city the person is browsing: cookie first, then their profile, then Kochi. */
export async function getCity(): Promise<string> {
  const store = await cookies();
  const c = store.get(CITY_COOKIE)?.value;
  if (c && (CITIES as readonly string[]).includes(c)) return c;
  const user = await getCurrentUser();
  if (user?.city && (CITIES as readonly string[]).includes(user.city)) return user.city;
  return "Kochi";
}
