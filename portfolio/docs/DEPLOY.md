# Deployment (Vercel)

## First deployment

1. Push this repository to GitHub.
2. In Vercel: **Add New → Project → Import** the repo.
3. **Root Directory**: set it to `portfolio` (this repo holds other apps alongside it).
4. Framework preset: Next.js (auto-detected).
5. **Environment Variables** (Production and Preview):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` = your production URL (set the preview value to the Vercel preview domain or leave it; it's only used for metadata and magic links)
   - `REVALIDATE_SECRET` (optional)
   - Do **not** add `SUPABASE_SERVICE_ROLE_KEY` unless you have a server-side job that needs it. The site never uses it.
6. Deploy. Then add your domain under **Settings → Domains** and update `NEXT_PUBLIC_SITE_URL` and the Supabase redirect URLs to match.

## How publishing reaches the live site

Public pages are cached (ISR, one hour) and tagged. Every save/publish/unpublish in the Admin Studio calls `revalidateTag` for the affected tags (`projects`, `project:<slug>`, `categories`, `pages`, `homepage`, `settings`), so changes appear within seconds without a redeploy.

If you ever edit data directly in Supabase, clear the caches with:

```bash
curl -X POST "https://YOUR-DOMAIN/api/revalidate?secret=YOUR_REVALIDATE_SECRET"
```

## Checklist after the first deploy

- [ ] `/` shows the homepage, `/work` lists projects, a project page opens.
- [ ] `/admin/login` → sign in → Overview loads.
- [ ] Upload an image in **Media Library** (confirms storage policies and the resumable endpoint).
- [ ] Publish a project and confirm it appears on `/work` within a few seconds.
- [ ] Unpublish it and confirm `/projects/<slug>` returns 404.

## CI

`.github/workflows/portfolio-ci.yml` runs typecheck, unit tests, the migration/RLS check and a production build on every push that touches `portfolio/`.
