# Rajmohan Tesseract · Portfolio + Admin Studio

A full-stack portfolio: an immersive public website and a private content management dashboard (`/admin`) that share one Supabase database and media storage.

| Layer | Stack |
| --- | --- |
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, React Three Fiber, GSAP |
| Backend | Supabase: PostgreSQL, Auth, Storage (resumable uploads), Row Level Security |
| Hosting | Vercel (site) + Supabase (data) |

## Quick start

```bash
cd portfolio
npm install
cp .env.example .env.local        # fill in your Supabase URL and keys
npm run dev                        # http://localhost:3000, admin at /admin
```

Then follow **docs/SETUP.md** (database + storage), **docs/ADMIN-SETUP.md** (your admin login) and **docs/DEPLOY.md** (Vercel).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Local development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (validation, media helpers) |
| `npm run db:check` | Runs the migration + seed in an in-process Postgres (PGlite) and asserts the RLS rules |
| `npm run admin:promote you@email.com [password]` | Makes an account an administrator (needs the service-role key in `.env.local`) |

## Documentation

- `docs/SETUP.md` – Supabase project, migrations, seed, storage, environment variables
- `docs/ADMIN-SETUP.md` – creating and promoting your admin user
- `docs/DEPLOY.md` – Vercel deployment and revalidation
- `docs/MANAGING-CONTENT.md` – how to add a film, upload media, publish, edit pages and the homepage
- `docs/SECURITY-AND-BACKUPS.md` – what protects your data, how to back up and restore

## Project layout

```
supabase/migrations/0001_init.sql   schema, RLS policies, storage bucket, SQL helpers
supabase/seed.sql                   categories, settings, homepage, pages, starter projects
src/app/(site)                      public website
src/app/admin                       Admin Studio (login, overview, projects, media, categories, pages, homepage, credits, settings, profile)
src/lib/actions                     server actions (all writes go through here, admin-checked + RLS)
src/lib/data                        cached public queries (tagged, revalidated on publish) and admin queries
src/components/public|admin|ui      UI
scripts/                            promote-admin, migration checker
```
