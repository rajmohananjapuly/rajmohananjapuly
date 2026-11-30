# Next session: launch the CMS site (option B)

Status at end of the last session: the full-stack app in `portfolio/` builds, type-checks, passes unit tests and the PGlite migration/RLS check, and runs end to end against placeholder credentials. It has **never been run against a real Supabase project**. That is the whole of the remaining work.

## What Rajmohan does before or at the start of the session

1. Create a Supabase project (supabase.com → New project, region Mumbai `ap-south-1`).
2. SQL Editor → run `portfolio/supabase/migrations/0001_init.sql`, then `portfolio/supabase/seed.sql`.
3. Have ready: Project URL, anon key, service-role key (Project Settings → API), and the admin email to use.

## What the session does

1. Put the three values in `portfolio/.env.local` (never commit), run `npm run db:check`, `npm run admin:promote -- <email> <temp-password>`.
2. `npm run dev`, then walk the live checklist in `DEPLOY.md`: sign in, upload an image and a video, create a project with thumbnail + credits + category, preview, publish, confirm it appears on `/work` and its category, unpublish, confirm 404.
3. Fix anything that breaks on the real stack (most likely spots: storage TUS endpoint headers, Supabase email redirect URLs, image transform URLs on the free plan → fall back to plain object URLs in `src/lib/media.ts`).
4. Vercel: new project from this repo, Root Directory `portfolio`, env vars `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, optional `REVALIDATE_SECRET`. Add the Vercel domain to Supabase Auth redirect URLs.
5. Merge the branch, confirm the production checklist, hand over `MANAGING-CONTENT.md`.

## Open questions carried over

- Is the Kotak BKC AI film Rajmohan's work? It is in the static site (`media/ai/`) and should be removed if not.
- Showreel file: none exists yet. The static site plays the Vimeo AI teaser; the CMS homepage hero takes any uploaded video.
- Headshot: none found in Drive.
