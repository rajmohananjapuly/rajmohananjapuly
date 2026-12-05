import { PrismaClient } from "@prisma/client";
import { quote } from "../src/lib/pricing";
import { syncMedia } from "./media";

const db = new PrismaClient();

const categories = [
  { slug: "friend", name: "Friend", emoji: "🧑‍🤝‍🧑", tagline: "Coffee, a walk, a movie, a laugh.", description: "Someone easy to hang out with for a few hours. Explore the city, grab a bite, or just chill.", sortOrder: 1 },
  { slug: "listener", name: "Listener", emoji: "👂", tagline: "Talk it out. No judgement.", description: "A patient, kind person who will simply listen when you need to get something off your chest.", sortOrder: 2 },
  { slug: "partner-experience", name: "Partner for a day", emoji: "💐", tagline: "A platonic boyfriend or girlfriend experience.", description: "A warm, attentive plus-one for a dinner, a wedding or a day out. Strictly platonic and respectful.", sortOrder: 3 },
  { slug: "father-figure", name: "Father figure", emoji: "👨‍🦳", tagline: "Advice, reassurance, a steady voice.", description: "A fatherly presence for guidance, life advice, or simply to feel looked after.", sortOrder: 4 },
  { slug: "mother-figure", name: "Mother figure", emoji: "👩‍🦳", tagline: "Warmth, care, and home-cooked wisdom.", description: "A motherly companion for comfort, care, and conversation.", sortOrder: 5 },
  { slug: "sibling", name: "Big brother / sister", emoji: "🫶", tagline: "Someone who has your back.", description: "An older-sibling type to hang out with, vent to, or ask for honest advice.", sortOrder: 6 },
  { slug: "grandparent", name: "Grandparent", emoji: "🧓", tagline: "Stories, patience and a slower pace.", description: "Spend time with a grandparent-like companion. Great for the lonely and the curious alike.", sortOrder: 7 },
  { slug: "mentor", name: "Mentor", emoji: "🎓", tagline: "Career, study, or life direction.", description: "An experienced professional to think through your next move with.", sortOrder: 8 },
  { slug: "gaming-buddy", name: "Gaming buddy", emoji: "🎮", tagline: "Co-op, ranked, or couch play.", description: "Someone to squad up with online or on the couch.", sortOrder: 9 },
  { slug: "plus-one", name: "Event plus-one", emoji: "🎉", tagline: "Never attend alone again.", description: "A friendly companion for weddings, parties, concerts and work events.", sortOrder: 10 },
  { slug: "travel-buddy", name: "Travel buddy", emoji: "🧭", tagline: "Explore with company.", description: "A local or fellow traveller to join you for a day trip or city exploration.", sortOrder: 11 },
  { slug: "language-partner", name: "Language partner", emoji: "🗣️", tagline: "Practice by talking to a real person.", description: "Casual conversation practice in English, Malayalam, Hindi, Tamil and more.", sortOrder: 12 },
];

type SeedCompanion = {
  name: string;
  email: string;
  city: string;
  headline: string;
  bio: string;
  hourlyRate: number;
  languages: string;
  modes: string;
  interests: string;
  categories: string[];
  verified?: boolean;
  backgroundChecked?: boolean;
  ratingAvg: number;
  ratingCount: number;
  completedBookings: number;
  responseMinutes?: number;
};

const companions: SeedCompanion[] = [
  { name: "Anjali Menon", email: "anjali@demo.bookmyfriend.app", city: "Kochi", headline: "Chai, long walks and honest conversations", bio: "I'm a 29-year-old illustrator who loves Fort Kochi evenings, bookshops and listening to people's stories. If you're new in town or just need company, I'm your person.", hourlyRate: 499, languages: "English,Malayalam,Hindi", modes: "IN_PERSON,VIDEO,VOICE", interests: "art,books,coffee,walks", categories: ["friend", "listener", "plus-one"], verified: true, backgroundChecked: true, ratingAvg: 4.9, ratingCount: 128, completedBookings: 143, responseMinutes: 12 },
  { name: "Rahul Nair", email: "rahul@demo.bookmyfriend.app", city: "Kochi", headline: "Your go-to gaming buddy and movie critic", bio: "Software engineer by day, FIFA and Valorant addict by night. Happy to squad up online or meet for a film at Lulu.", hourlyRate: 349, languages: "English,Malayalam", modes: "IN_PERSON,VIDEO,CHAT", interests: "gaming,movies,football", categories: ["friend", "gaming-buddy", "sibling"], verified: true, ratingAvg: 4.7, ratingCount: 64, completedBookings: 71, responseMinutes: 25 },
  { name: "Thomas Varghese", email: "thomas@demo.bookmyfriend.app", city: "Thiruvananthapuram", headline: "Retired teacher. Here to listen and guide.", bio: "I taught Physics for 34 years. My kids live abroad, so I know what loneliness feels like from both sides. Let's talk about anything — exams, careers, family, or cricket.", hourlyRate: 399, languages: "English,Malayalam", modes: "IN_PERSON,VOICE,VIDEO", interests: "cricket,gardening,teaching", categories: ["father-figure", "mentor", "listener", "grandparent"], verified: true, backgroundChecked: true, ratingAvg: 5.0, ratingCount: 212, completedBookings: 230, responseMinutes: 40 },
  { name: "Lakshmi Pillai", email: "lakshmi@demo.bookmyfriend.app", city: "Kochi", headline: "A mother's warmth, a friend's ear", bio: "Homemaker, amazing cook (ask anyone), and a very good hugger. I'll bring snacks. Come talk to me about anything that's weighing on you.", hourlyRate: 449, languages: "Malayalam,English,Tamil", modes: "IN_PERSON,VOICE", interests: "cooking,temple visits,music", categories: ["mother-figure", "listener", "grandparent"], verified: true, backgroundChecked: true, ratingAvg: 4.95, ratingCount: 180, completedBookings: 196, responseMinutes: 60 },
  { name: "Aditya Sharma", email: "aditya@demo.bookmyfriend.app", city: "Bengaluru", headline: "Product manager & your plus-one for any event", bio: "Weddings, office parties, gallery openings — I clean up well and I'm great at small talk. Also happy to be a sounding board for your startup idea.", hourlyRate: 799, languages: "English,Hindi,Kannada", modes: "IN_PERSON,VIDEO", interests: "startups,wine,travel,jazz", categories: ["partner-experience", "plus-one", "mentor"], verified: true, backgroundChecked: true, ratingAvg: 4.8, ratingCount: 92, completedBookings: 101, responseMinutes: 18 },
  { name: "Meera Krishnan", email: "meera@demo.bookmyfriend.app", city: "Chennai", headline: "Warm, witty, and a great date-for-a-day", bio: "Classical dancer and part-time podcaster. I'll be the plus-one who actually makes the evening fun. Strictly platonic, endlessly kind.", hourlyRate: 699, languages: "Tamil,English", modes: "IN_PERSON,VIDEO,VOICE", interests: "dance,podcasts,food", categories: ["partner-experience", "friend", "plus-one"], verified: true, ratingAvg: 4.85, ratingCount: 77, completedBookings: 84, responseMinutes: 20 },
  { name: "Dev Patel", email: "dev@demo.bookmyfriend.app", city: "Mumbai", headline: "Big brother energy. Straight talk, no drama.", bio: "I've been through the bad breakup, the career switch and the move away from home. Happy to be the elder brother who tells you what nobody else will.", hourlyRate: 549, languages: "Hindi,English,Gujarati", modes: "IN_PERSON,VOICE,CHAT", interests: "fitness,bikes,street food", categories: ["sibling", "mentor", "friend"], verified: true, ratingAvg: 4.6, ratingCount: 41, completedBookings: 48, responseMinutes: 15 },
  { name: "Grace D'Souza", email: "grace@demo.bookmyfriend.app", city: "Bengaluru", headline: "English conversation partner & travel buddy", bio: "Former cabin crew, now a freelance writer. I love showing people around Bengaluru's cafés and helping them get comfortable speaking English.", hourlyRate: 599, languages: "English,Hindi,Konkani", modes: "IN_PERSON,VIDEO,VOICE,CHAT", interests: "travel,writing,cafes", categories: ["travel-buddy", "language-partner", "friend"], verified: true, backgroundChecked: true, ratingAvg: 4.9, ratingCount: 156, completedBookings: 170, responseMinutes: 10 },
  { name: "Suresh Kumar", email: "suresh@demo.bookmyfriend.app", city: "Hyderabad", headline: "Grandpa stories and a game of chess", bio: "72 and still curious. I'll beat you at chess, tell you about the Hyderabad of the 60s, and listen to whatever is on your mind.", hourlyRate: 299, languages: "Telugu,Hindi,English", modes: "IN_PERSON,VOICE", interests: "chess,history,tea", categories: ["grandparent", "father-figure", "listener"], verified: true, backgroundChecked: true, ratingAvg: 4.95, ratingCount: 68, completedBookings: 70, responseMinutes: 90 },
  { name: "Priya Raghavan", email: "priya@demo.bookmyfriend.app", city: "Kochi", headline: "Psychology grad. Here to listen, really listen.", bio: "I'm not a therapist and I won't pretend to be, but I'm a trained listener and I care. Late-night voice calls welcome.", hourlyRate: 449, languages: "English,Malayalam,Tamil", modes: "VOICE,VIDEO,CHAT", interests: "psychology,poetry,yoga", categories: ["listener", "friend", "sibling"], verified: true, ratingAvg: 4.9, ratingCount: 203, completedBookings: 221, responseMinutes: 8 },
  { name: "Arjun Reddy", email: "arjun@demo.bookmyfriend.app", city: "Hyderabad", headline: "Weekend explorer, trekker, foodie", bio: "If it involves a bike, a trail, or a biryani, count me in. Perfect company for a day out when your friends are busy.", hourlyRate: 399, languages: "Telugu,English,Hindi", modes: "IN_PERSON", interests: "trekking,biryani,photography", categories: ["travel-buddy", "friend", "gaming-buddy"], ratingAvg: 4.5, ratingCount: 22, completedBookings: 25, responseMinutes: 45 },
  { name: "Nandini Iyer", email: "nandini@demo.bookmyfriend.app", city: "Pune", headline: "Career mentor for first-jobbers", bio: "15 years in HR at large tech companies. I help freshers and career-switchers figure out resumes, interviews and office politics.", hourlyRate: 899, languages: "English,Marathi,Hindi", modes: "VIDEO,VOICE", interests: "careers,hiring,running", categories: ["mentor", "mother-figure"], verified: true, backgroundChecked: true, ratingAvg: 4.8, ratingCount: 134, completedBookings: 140, responseMinutes: 120 },
];

const reviewLines = [
  "Felt like catching up with an old friend. Highly recommend.",
  "Was nervous at first but they made it so easy. Will book again.",
  "Exactly what I needed after a rough week.",
  "Punctual, kind, and genuinely interested in what I had to say.",
  "Made my cousin's wedding so much more fun. Perfect plus-one.",
  "Great listener. Didn't try to fix me, just heard me out.",
];

async function main() {
  console.log("Seeding Book My Friend…");

  await db.review.deleteMany();
  await db.booking.deleteMany();
  await db.companionCategory.deleteMany();
  await db.companionProfile.deleteMany();
  await db.category.deleteMany();
  await db.user.deleteMany();

  const cats = new Map<string, string>();
  for (const c of categories) {
    const row = await db.category.create({ data: c });
    cats.set(c.slug, row.id);
  }

  // Demo customers
  const customer = await db.user.create({
    data: { name: "Rajmohan A", email: "customer@demo.bookmyfriend.app", role: "CUSTOMER", city: "Kochi", phone: "+91 98765 43210" },
  });
  await db.user.create({
    data: { name: "Admin", email: "admin@demo.bookmyfriend.app", role: "ADMIN", city: "Kochi" },
  });
  const customer2 = await db.user.create({
    data: { name: "Sneha Varma", email: "sneha@demo.bookmyfriend.app", role: "CUSTOMER", city: "Bengaluru" },
  });

  const profiles: { id: string; hourlyRate: number; categoryIds: string[] }[] = [];
  for (const c of companions) {
    const user = await db.user.create({
      data: { name: c.name, email: c.email, role: "COMPANION", city: c.city },
    });
    const profile = await db.companionProfile.create({
      data: {
        userId: user.id,
        headline: c.headline,
        bio: c.bio,
        hourlyRate: c.hourlyRate,
        city: c.city,
        languages: c.languages,
        modes: c.modes,
        interests: c.interests,
        verified: c.verified ?? false,
        verificationStatus: c.verified ? "VERIFIED" : "NONE",
        backgroundChecked: c.backgroundChecked ?? false,
        ratingAvg: c.ratingAvg,
        ratingCount: c.ratingCount,
        completedBookings: c.completedBookings,
        responseMinutes: c.responseMinutes ?? 30,
        categories: {
          create: c.categories.map((slug) => ({ categoryId: cats.get(slug)! })),
        },
      },
    });
    profiles.push({ id: profile.id, hourlyRate: c.hourlyRate, categoryIds: c.categories.map((s) => cats.get(s)!) });
  }

  // A few past and upcoming bookings for the demo customer
  const now = new Date();
  const day = 24 * 60 * 60 * 1000;
  const sample = [
    { p: profiles[0], offsetDays: -12, hours: 2, mode: "IN_PERSON", status: "COMPLETED", review: 5 },
    { p: profiles[2], offsetDays: -5, hours: 1, mode: "VOICE", status: "COMPLETED", review: 5 },
    { p: profiles[9], offsetDays: -2, hours: 1, mode: "VIDEO", status: "COMPLETED", review: 4 },
    { p: profiles[1], offsetDays: 2, hours: 3, mode: "IN_PERSON", status: "CONFIRMED" },
    { p: profiles[4], offsetDays: 6, hours: 4, mode: "IN_PERSON", status: "REQUESTED" },
  ];

  let i = 0;
  for (const s of sample) {
    const q = quote(s.p.hourlyRate, s.hours);
    const startAt = new Date(now.getTime() + s.offsetDays * day);
    startAt.setHours(18, 0, 0, 0);
    const booking = await db.booking.create({
      data: {
        customerId: customer.id,
        companionId: s.p.id,
        categoryId: s.p.categoryIds[0],
        mode: s.mode,
        startAt,
        hours: s.hours,
        status: s.status,
        subtotal: q.subtotal,
        platformFee: q.platformFee,
        tax: q.tax,
        total: q.total,
        paymentStatus: s.status === "REQUESTED" ? "PENDING" : "PAID",
        paymentMethod: s.status === "REQUESTED" ? null : "UPI",
        locationNote: s.mode === "IN_PERSON" ? "Kashi Art Café, Fort Kochi" : null,
      },
    });
    if (s.review) {
      await db.review.create({
        data: {
          bookingId: booking.id,
          authorId: customer.id,
          companionId: s.p.id,
          rating: s.review,
          comment: reviewLines[i % reviewLines.length],
        },
      });
    }
    i++;
  }

  // Sprinkle reviews from the second customer so profiles don't look empty
  for (const [idx, p] of profiles.entries()) {
    const q = quote(p.hourlyRate, 2);
    const startAt = new Date(now.getTime() - (20 + idx) * day);
    const booking = await db.booking.create({
      data: {
        customerId: customer2.id,
        companionId: p.id,
        categoryId: p.categoryIds[0],
        mode: "IN_PERSON",
        startAt,
        hours: 2,
        status: "COMPLETED",
        subtotal: q.subtotal,
        platformFee: q.platformFee,
        tax: q.tax,
        total: q.total,
        paymentStatus: "PAID",
        paymentMethod: "CARD",
      },
    });
    await db.review.create({
      data: {
        bookingId: booking.id,
        authorId: customer2.id,
        companionId: p.id,
        rating: 5,
        comment: reviewLines[(idx + 2) % reviewLines.length],
      },
    });
  }

  await syncMedia(db);
  console.log(`Seeded ${categories.length} categories, ${companions.length} companions, 2 customers.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
