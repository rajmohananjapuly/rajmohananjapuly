import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { loginAs } from "@/lib/actions";
import { Avatar } from "@/components/Avatar";
import { SignupForm } from "./SignupForm";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next = "/", error } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(next);

  const demoUsers = await db.user.findMany({
    where: { email: { in: ["customer@demo.bookmyfriend.app", "anjali@demo.bookmyfriend.app", "thomas@demo.bookmyfriend.app"] } },
    include: { companionProfile: { select: { id: true } } },
  });

  return (
    <div className="mx-auto grid max-w-4xl gap-8 px-4 py-12 md:grid-cols-2">
      <div>
        <h1 className="text-3xl font-bold">Welcome back</h1>
        <p className="mt-1 text-muted">Pick a demo account to explore the app from either side.</p>
        {error && <p className="mt-3 text-sm text-rose-700">That account doesn&apos;t exist.</p>}
        <ul className="mt-5 grid gap-3">
          {demoUsers.map((u) => (
            <li key={u.id}>
              <form action={loginAs} className="card flex items-center gap-3 p-3">
                <input type="hidden" name="userId" value={u.id} />
                <input type="hidden" name="next" value={next} />
                <Avatar name={u.name} size={44} />
                <div className="flex-1">
                  <div className="font-semibold">{u.name}</div>
                  <div className="text-xs text-muted">{u.companionProfile ? "Companion account" : "Customer account"}</div>
                </div>
                <button className="btn-secondary">Continue</button>
              </form>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted">
          Demo sign-in only. Production will use phone OTP and social login.
        </p>
      </div>

      <div className="card p-6">
        <h2 className="text-xl font-bold">New here?</h2>
        <p className="mt-1 text-sm text-muted">Create an account in seconds.</p>
        <div className="mt-4">
          <SignupForm next={next} />
        </div>
      </div>
    </div>
  );
}
