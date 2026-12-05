import Link from "next/link";
import { getSessionUserRaw } from "@/lib/auth";
import { logout } from "@/lib/actions";

export const metadata = { title: "Account suspended" };

export default async function SuspendedPage() {
  const raw = await getSessionUserRaw();
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <div className="text-6xl">⛔</div>
      <h1 className="mt-4 text-2xl font-extrabold">This account is suspended</h1>
      <p className="mt-2 text-muted">
        {raw?.name ? `${raw.name}, your` : "Your"} account was suspended by our safety team for breaking the community rules. If you think this is a mistake, write to safety@bookmyfriend.app.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/safety" className="btn-secondary">Community rules</Link>
        <form action={logout}><button className="btn-primary">Log out</button></form>
      </div>
    </div>
  );
}
