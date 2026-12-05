import type { PrismaClient } from "@prisma/client";

/** Images shipped in /public/images. Keyed by category slug and companion email. */
export const CATEGORY_IMAGES: Record<string, string> = {
  friend: "/images/categories/friend.jpg",
  listener: "/images/categories/listener.jpg",
  "partner-experience": "/images/categories/partner-experience.jpg",
  "father-figure": "/images/categories/father-figure.jpg",
  "mother-figure": "/images/categories/mother-figure.jpg",
  sibling: "/images/categories/sibling.jpg",
  grandparent: "/images/categories/grandparent.jpg",
  mentor: "/images/categories/mentor.jpg",
  "gaming-buddy": "/images/categories/gaming-buddy.jpg",
  "plus-one": "/images/categories/plus-one.jpg",
  "travel-buddy": "/images/categories/travel-buddy.jpg",
  "language-partner": "/images/categories/language-partner.jpg",
};

export const COMPANION_AVATARS: Record<string, string> = {
  "anjali@demo.bookmyfriend.app": "/images/companions/anjali.jpg",
  "rahul@demo.bookmyfriend.app": "/images/companions/rahul.jpg",
  "thomas@demo.bookmyfriend.app": "/images/companions/thomas.jpg",
  "lakshmi@demo.bookmyfriend.app": "/images/companions/lakshmi.jpg",
  "aditya@demo.bookmyfriend.app": "/images/companions/aditya.jpg",
  "meera@demo.bookmyfriend.app": "/images/companions/meera.jpg",
  "dev@demo.bookmyfriend.app": "/images/companions/dev.jpg",
  "grace@demo.bookmyfriend.app": "/images/companions/grace.jpg",
  "suresh@demo.bookmyfriend.app": "/images/companions/suresh.jpg",
  "priya@demo.bookmyfriend.app": "/images/companions/priya.jpg",
  "arjun@demo.bookmyfriend.app": "/images/companions/arjun.jpg",
  "nandini@demo.bookmyfriend.app": "/images/companions/nandini.jpg",
};

/** Idempotent: attaches images to existing rows. Safe to run on every deploy. */
export async function syncMedia(db: PrismaClient) {
  let n = 0;
  // Demo admin account (idempotent) so the admin panel can be explored.
  await db.user.upsert({
    where: { email: "admin@demo.bookmyfriend.app" },
    update: { role: "ADMIN" },
    create: { name: "Admin", email: "admin@demo.bookmyfriend.app", role: "ADMIN", city: "Kochi" },
  });
  await db.companionProfile.updateMany({ where: { verified: true, verificationStatus: "NONE" }, data: { verificationStatus: "VERIFIED" } });
  for (const [slug, imageUrl] of Object.entries(CATEGORY_IMAGES)) {
    const r = await db.category.updateMany({ where: { slug }, data: { imageUrl } });
    n += r.count;
  }
  for (const [email, avatarUrl] of Object.entries(COMPANION_AVATARS)) {
    const r = await db.user.updateMany({ where: { email }, data: { avatarUrl } });
    n += r.count;
  }
  return n;
}
