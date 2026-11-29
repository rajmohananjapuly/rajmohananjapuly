# Book My Friend

Book a friend, a listener, a mentor, a plus-one, or a parent-like presence **by the hour**.
The booking model mirrors home-services marketplaces (Urban Company style): browse → book a slot →
provider accepts → pay → meet → rate. Here the "service" is platonic human company.

## Run it locally

```bash
cd book-my-friend
npm run setup     # installs deps, creates the SQLite DB and seeds demo data
npm run dev       # http://localhost:3000
```

**Logging in**: enter a mobile number or email and you get a 6-digit one-time code. In development the code is shown on screen (and printed in the server log), so no SMS provider is needed. The Log in page also lists quick demo accounts (one customer, two companions) in development only.

Other scripts:

| Script | What it does |
| --- | --- |
| `npm run db:reset` | Wipe and re-seed the local database |
| `npm run build && npm start` | Production build and server |
| `npm run lint` | ESLint |

## What's in the MVP

**Customer side**
- Home page with 12 connection categories (Friend, Listener, Partner for a day, Father/Mother figure, Sibling, Grandparent, Mentor, Gaming buddy, Event plus-one, Travel buddy, Language partner).
- Browse companions with filters: category, city, mode (in person / video / voice / chat), max price, sort.
- Companion profile: bio, verification badges, languages, interests, reviews, hourly rate.
- Booking flow: pick category, mode, date, start time (15-min steps), duration, meeting place, notes. Live price breakdown.
- My bookings (upcoming / past) and booking detail with status timeline, mock payment (UPI / card / wallet), cancellation and review.

**Companion side**
- "Become a friend" onboarding: headline, bio, categories, modes, hourly rate, min/max hours, languages, interests.
- Dashboard: pending requests (accept / decline), upcoming (start / complete), history, earnings summary.

**Platform rules baked in**
- Hourly pricing: `rate × hours` + 10% platform fee (min ₹49) + 18% GST on the fee.
- Bookings need 1 hour notice, can't overlap another active booking for the same companion, must be within the companion's min/max hours and offered modes. In-person bookings require a public meeting place.
- Ratings are recomputed from real reviews after each one is posted.
- Safety page with community rules: platonic only, ID verification, public places, in-app comms, SOS.

**Auth**
- Phone or email OTP login (6-digit code, 10-minute expiry, 5 attempts, 30-second resend throttle, codes stored hashed).
- New users complete a short profile (name, city) after verifying.
- Session cookie is HMAC-signed with `AUTH_SECRET`, so it can't be forged.

**API** (for a future mobile app): `GET /api/categories`, `GET /api/companions?category=&city=&mode=`, `GET /api/bookings` (signed-in user).

## Tech

Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind CSS v4 · Prisma 6 · SQLite (dev).
Switch the Prisma datasource to PostgreSQL for production.

## Not done yet (next steps)

- Hook OTP delivery to a real SMS / email provider (MSG91, Twilio, Resend): see `src/lib/otp.ts` → `deliverOtp`. Login, signed session cookies and rate limiting are already done.
- Google / Apple social login.
- Real payments (Razorpay / Stripe) and companion payouts.
- ID verification + background check integration.
- In-app chat, voice and video (e.g. Twilio / 100ms) and SOS / live location.
- Companion availability calendar and profile editing.
- Admin panel for moderation and disputes.
- Push notifications / WhatsApp alerts for booking updates.
- Native mobile app (React Native / Expo) on top of the API routes.
