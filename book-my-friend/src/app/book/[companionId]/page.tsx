import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "@/components/Avatar";
import { RatingStars } from "@/components/RatingStars";
import { BookingForm } from "./BookingForm";
import { splitCsv, type Mode } from "@/lib/constants";

export const metadata = { title: "Book" };

export default async function BookPage({ params }: { params: Promise<{ companionId: string }> }) {
  const { companionId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/book/${companionId}`)}`);

  const companion = await db.companionProfile.findUnique({
    where: { id: companionId },
    include: { user: true, categories: { include: { category: true } } },
  });
  if (!companion || !companion.isActive) notFound();
  const prior = await db.booking.count({ where: { customerId: user.id, status: { not: "DECLINED" } } });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link href={`/companions/${companion.id}`} className="text-sm text-muted hover:text-foreground">← Back to profile</Link>
      <div className="mt-3 flex items-center gap-4">
        <Avatar name={companion.user.name} src={companion.user.avatarUrl} size={56} />
        <div>
          <h1 className="text-2xl font-bold">Book time with {companion.user.name}</h1>
          <div className="flex items-center gap-2 text-sm text-muted">
            <RatingStars value={companion.ratingAvg} count={companion.ratingCount} />
            <span>·</span>
            <span>{companion.city}</span>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <BookingForm
          companionId={companion.id}
          companionName={companion.user.name}
          hourlyRate={companion.hourlyRate}
          minHours={companion.minHours}
          maxHours={companion.maxHours}
          modes={splitCsv(companion.modes) as Mode[]}
          categories={companion.categories.map(({ category }) => ({
            id: category.id,
            name: category.name,
            emoji: category.emoji,
          }))}
          firstBooking={prior === 0}
        />
      </div>
    </div>
  );
}
