# Book My Friend

Live: https://bookmyfriend.vercel.app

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

## Deploy to Vercel (one click)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Frajmohananjapuly%2Frajmohananjapuly%2Ftree%2Fclaude%2Fbook-my-friend-app-fz461v%2Fbook-my-friend&project-name=book-my-friend&repository-name=book-my-friend&stores=%5B%7B%22type%22%3A%22postgres%22%7D%5D&env=AUTH_SECRET%2COTP_SHOW_CODE%2CSHOW_DEMO_LOGIN&envDescription=AUTH_SECRET%3A%20any%20long%20random%20text.%20OTP_SHOW_CODE%20and%20SHOW_DEMO_LOGIN%3A%20set%20to%20true%20for%20a%20test%20deployment%20so%20login%20codes%20show%20on%20screen.)

The button copies the app into a new repo in your GitHub account, creates a free Postgres database, asks for three
environment variables, and deploys. The build (`npm run vercel-build`) pushes the schema and seeds demo data on the
first run.

| Variable | Value |
| --- | --- |
| `AUTH_SECRET` | Any long random text (signs login cookies) |
| `OTP_SHOW_CODE` | `true` for testing: the login code is shown on screen. Remove once an SMS provider is wired up. |
| `SHOW_DEMO_LOGIN` | `true` to list the demo accounts on the login page |

## Identity

**"Company, by the hour."** Night edition: ink surfaces (#121019 / #1b1826) with a faint dot grain and cream type (#f4efe6), chai orange (#f0742a) as the action colour, monsoon teal (#2a9d8a) for trust, marigold (#f6c445) for highlights. Headlines in Fraunces (a soft serif, italics for emphasis), body in Geist. The logo is two overlapping circles: the overlap is the hour spent together.

Product lessons baked into the design, drawn from how rent-a-friend and dinner-with-strangers services are received online: trust is the whole product (verification and public-places rules shown before anything else); the first minutes are the scary part (every profile shows how an hour usually goes); people want someone like them (languages, interests and what others book the person for); no shame in the copy ("company", never "lonely"); real reviews as proof.

Discovery borrows from District (Zomato): your city sits in the header and drives every list, "Tonight / Tomorrow / This weekend" chips filter by real calendars, horizontal rails (Free this evening, Trending, Under ₹400, New), a search box, an offer strip (`FIRST100`), and a sticky book bar on profiles on phones.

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

**Trust & operations (phase 1)**
- Profile editing with photo upload (Vercel Blob in production, local folder in development).
- Companion ID verification: upload a government ID, admin approves or rejects, verified badge follows.
- Reports: either side of a booking can report a problem; admins resolve or suspend. Suspended accounts are logged out everywhere and hidden from search.
- Admin panel at `/admin` (role ADMIN, or any email listed in `ADMIN_EMAILS`): overview, verifications, reports, users, bookings with cancel-and-refund.
- Razorpay checkout: set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` and the booking page switches from demo payment to real Razorpay Checkout with signature verification and refunds on cancellation.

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
- Companion payouts (RazorpayX) using the UPI ID collected on the profile.
- Automated ID checks (DigiLocker / KYC vendor) to replace manual admin review.
- In-app chat, voice and video (e.g. Twilio / 100ms) and SOS / live location.
- Companion availability calendar.
- Push notifications / WhatsApp alerts for booking updates.
- Native mobile app (React Native / Expo) on top of the API routes.
