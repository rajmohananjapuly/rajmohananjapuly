import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ProfileForm } from "./ProfileForm";
import { CompanionEditForm } from "./CompanionEditForm";
import { VerificationForm } from "./VerificationForm";
import { splitCsv, VERIFICATION_LABELS } from "@/lib/constants";

export const metadata = { title: "My profile" };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/profile");
  const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" } });
  const cp = user.companionProfile
    ? await db.companionProfile.findUnique({ where: { id: user.companionProfile.id }, include: { categories: true } })
    : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">My profile</h1>
      <p className="mt-1 text-muted">Your photo and details are what others see when you book or get booked.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="card p-6">
          <h2 className="text-lg font-bold">About you</h2>
          <div className="mt-4">
            <ProfileForm user={{ name: user.name, city: user.city, phone: user.phone, avatarUrl: user.avatarUrl, email: user.email }} />
          </div>
        </section>

        {cp ? (
          <div className="space-y-6">
            <section className="card p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Identity verification</h2>
                <span className={`sticker ${cp.verificationStatus === "VERIFIED" ? "bg-lime text-ink" : cp.verificationStatus === "PENDING" ? "bg-amber-100 text-amber-800" : cp.verificationStatus === "REJECTED" ? "bg-rose-100 text-rose-800" : "bg-border text-muted"}`}>
                  {VERIFICATION_LABELS[cp.verificationStatus] ?? cp.verificationStatus}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted">
                Verified companions get the ✔ badge and rank higher. Upload a photo of a government ID (Aadhaar, PAN, passport or driving licence). Only our safety team sees it.
              </p>
              <div className="mt-4">
                <VerificationForm status={cp.verificationStatus} />
              </div>
            </section>

            <section className="card p-6">
              <h2 className="text-lg font-bold">Companion profile</h2>
              <p className="mt-1 text-sm text-muted">
                <Link href={`/companions/${cp.id}`} className="text-brand underline">See your public profile</Link>
              </p>
              <div className="mt-4">
                <CompanionEditForm
                  categories={categories.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji }))}
                  profile={{
                    headline: cp.headline,
                    bio: cp.bio,
                    hourlyRate: cp.hourlyRate,
                    city: cp.city,
                    languages: splitCsv(cp.languages).join(", "),
                    interests: splitCsv(cp.interests).join(", "),
                    modes: splitCsv(cp.modes),
                    categoryIds: cp.categories.map((c) => c.categoryId),
                    minHours: cp.minHours,
                    maxHours: cp.maxHours,
                    isActive: cp.isActive,
                    payoutUpi: cp.payoutUpi ?? "",
                  }}
                />
              </div>
            </section>
          </div>
        ) : (
          <section className="card flex flex-col items-start justify-center gap-3 p-6">
            <h2 className="text-lg font-bold">Want to earn by being great company?</h2>
            <p className="text-sm text-muted">Set your own rate and hours. Most friends earn ₹300–₹900 an hour.</p>
            <Link href="/become-a-friend" className="btn-brand">Become a friend →</Link>
          </section>
        )}
      </div>
    </div>
  );
}
