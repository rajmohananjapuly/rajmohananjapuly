import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { CompanionForm } from "./CompanionForm";

export const metadata = { title: "Become a friend" };

export default async function BecomeAFriendPage() {
  const user = await getCurrentUser();
  if (user?.companionProfile) redirect("/dashboard");
  const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" } });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="grid gap-10 md:grid-cols-[1fr_1.4fr]">
        <div>
          <span className="chip chip-active">Earn on your schedule</span>
          <h1 className="mt-3 text-3xl">Be the friend <span className="display-italic text-brand">someone needs today.</span></h1>
          <p className="mt-3 text-muted">
            Set your own hourly rate, choose how you want to connect, and accept only the bookings you like. Most companions earn ₹300–₹900 per hour.
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            <li className="flex gap-3"><span>🛡</span><span><strong>Verified community.</strong> Every customer is ID-verified too, and in-person meetings happen in public places.</span></li>
            <li className="flex gap-3"><span>💸</span><span><strong>Weekly payouts.</strong> You keep 100% of your hourly rate. Customers pay the platform fee.</span></li>
            <li className="flex gap-3"><span>🚫</span><span><strong>Platonic only.</strong> Our rules protect you: no romantic or sexual services, ever. Decline anything that feels off.</span></li>
            <li className="flex gap-3"><span>📱</span><span><strong>You&apos;re in control.</strong> Pause your profile anytime, block anyone, and reach support 24×7.</span></li>
          </ul>
          {!user && (
            <p className="mt-6 rounded-xl border border-border bg-card p-4 text-sm">
              <Link href="/login?next=/become-a-friend" className="font-semibold text-brand">Log in or create an account</Link> to set up your companion profile.
            </p>
          )}
        </div>
        <div className="card p-6">
          <h2 className="text-xl font-bold">Your companion profile</h2>
          <p className="mt-1 text-sm text-muted">This is what people see when they browse.</p>
          <div className="mt-5">
            <CompanionForm categories={categories.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji }))} defaultCity={user?.city ?? "Kochi"} loggedIn={!!user} />
          </div>
        </div>
      </div>
    </div>
  );
}
