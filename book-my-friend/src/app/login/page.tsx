import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { loginAsDemo } from "@/lib/actions";
import { Avatar } from "@/components/Avatar";
import { OtpLogin } from "./OtpLogin";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next = "/" } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(next.startsWith("/") ? next : "/");

  const showDemo = process.env.NODE_ENV !== "production" || process.env.SHOW_DEMO_LOGIN === "true";
  const demoUsers = showDemo
    ? await db.user.findMany({
        where: { email: { in: ["customer@demo.bookmyfriend.app", "anjali@demo.bookmyfriend.app", "thomas@demo.bookmyfriend.app", "admin@demo.bookmyfriend.app"] } },
        include: { companionProfile: { select: { id: true } } },
      })
    : [];

  return (
    <div className="mx-auto grid max-w-4xl gap-8 px-4 py-12 md:grid-cols-2">
      <div className="card p-6">
        <h1 className="text-2xl font-bold">Log in or sign up</h1>
        <p className="mt-1 text-sm text-muted">We&apos;ll send a one-time code. No passwords to remember.</p>
        <div className="mt-5">
          <OtpLogin next={next} />
        </div>
      </div>

      {showDemo && (
        <div>
          <h2 className="text-lg font-semibold">Quick demo accounts</h2>
          <p className="mt-1 text-sm text-muted">Test accounts to explore the app from either side.</p>
          <ul className="mt-4 grid gap-3">
            {demoUsers.map((u) => (
              <li key={u.id}>
                <form action={loginAsDemo} className="card flex items-center gap-3 p-3">
                  <input type="hidden" name="userId" value={u.id} />
                  <input type="hidden" name="next" value={next} />
                  <Avatar name={u.name} src={u.avatarUrl} size={44} />
                  <div className="flex-1">
                    <div className="font-semibold">{u.name}</div>
                    <div className="text-xs text-muted">{u.role === "ADMIN" ? "Admin account" : u.companionProfile ? "Companion account" : "Customer account"}</div>
                  </div>
                  <button className="btn-secondary">Continue</button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
