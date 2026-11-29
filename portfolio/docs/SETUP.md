# Setup: Supabase + environment

You need a free Supabase account and about 15 minutes.

## 1. Create the Supabase project

1. Go to https://supabase.com/dashboard → **New project**. Pick a name, a strong database password (save it) and the region closest to your visitors (Mumbai: `ap-south-1`).
2. Wait for the project to finish provisioning.

## 2. Run the database migration

1. Open **SQL Editor** → **New query**.
2. Paste the whole contents of `supabase/migrations/0001_init.sql` and click **Run**. It creates every table, index, policy, the `media` storage bucket and the helper functions. It is safe to re-run.
3. New query → paste `supabase/seed.sql` → **Run**. This adds the five categories, site settings, the homepage, five pages and a handful of starter projects built from the résumé. Delete or edit them later in the Admin Studio.

Alternative with the Supabase CLI:

```bash
supabase link --project-ref YOUR_REF
supabase db push                 # applies supabase/migrations
supabase db query < supabase/seed.sql
```

## 3. Configure Authentication

1. **Authentication → Providers → Email**: keep *Email* enabled. Decide whether you want *Confirm email* on (recommended in production).
2. **Authentication → URL Configuration**: set **Site URL** to your production URL (e.g. `https://rajmohanfilms.com`) and add these **Redirect URLs**:
   - `http://localhost:3000/auth/callback`
   - `https://YOUR-DOMAIN/auth/callback`
   - `https://*.vercel.app/auth/callback` (for preview deployments)

## 4. Storage

The migration already created the public `media` bucket with a 5 GB per-file limit and an allow-list of image and video types. Nothing else to do. If your plan has a lower per-file limit (the free plan caps uploads at 50 MB), either upgrade or use Vimeo/YouTube links for long films.

## 5. Environment variables

Copy `.env.example` to `.env.local` and fill in, from **Project Settings → API**:

| Variable | Where it's used |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server (safe: RLS restricts it) |
| `SUPABASE_SERVICE_ROLE_KEY` | **only** `scripts/promote-admin.mjs`. Never add it to Vercel unless you need server-side maintenance jobs. It is never read by the website. |
| `NEXT_PUBLIC_SITE_URL` | canonical URL for metadata, sitemap and magic links |
| `REVALIDATE_SECRET` | optional, protects `POST /api/revalidate` |

## 6. Verify

```bash
npm run db:check     # runs the SQL in an in-process Postgres and tests the security rules
npm run dev
```

Open http://localhost:3000. You should see the seeded homepage. Continue with `docs/ADMIN-SETUP.md`.
