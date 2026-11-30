# Security, reliability and backups

## What protects the content

- **Authentication**: Supabase Auth (email + password, or magic link). Sessions are HTTP-only cookies refreshed by Next.js middleware.
- **Authorization, three layers**:
  1. Middleware redirects unauthenticated requests away from `/admin`.
  2. Every server action and admin page calls `requireAdmin()` (checks `profiles.role = 'admin'`).
  3. **Row Level Security** in Postgres: visitors can only read published projects, visible categories, published pages, the published homepage and media that is referenced by something public. Writes require `is_admin()`. Storage policies allow uploads/deletes only for admins. These rules hold even if someone bypasses the website and talks to Supabase directly with the anon key.
- **Secrets**: only the anon key reaches the browser. The service-role key is used by one local script and must never be set as a `NEXT_PUBLIC_` variable.
- **Uploads**: type and size are validated in the browser, in the `prepareUpload` server action, by the bucket's MIME allow-list and file-size limit, and by a check constraint on `media_assets`. Object names are random UUIDs, never user-supplied.
- **Input**: all writes pass through zod schemas (length limits, URL patterns, slug format). Markdown is rendered with raw HTML disabled.
- **Deletion**: media can't be deleted while referenced; projects, categories and pages ask for confirmation; categories with projects can't be deleted.

## Backups

Supabase Pro projects take daily automatic backups (Project Settings → Database → Backups). On the free plan, back up yourself:

```bash
# Database (schema + data)
supabase db dump --linked -f backup-$(date +%F).sql
# Media files: download the bucket with the Supabase CLI or the dashboard (Storage → media → ⋯ → Download)
```

Or schedule `pg_dump` against the connection string from Project Settings → Database.

## Restore

1. Create a new Supabase project.
2. Run `supabase/migrations/0001_init.sql`.
3. Restore the dump (`psql "$DATABASE_URL" < backup.sql`) or re-run `seed.sql` for a clean start.
4. Re-upload media into the `media` bucket at the same paths (paths are stored in `media_assets.path`).
5. Update the environment variables in Vercel and redeploy.

## Operational notes

- Public pages are cached for an hour and purged on every publish; `POST /api/revalidate?secret=…` purges everything.
- Keep `REVALIDATE_SECRET` and the service-role key out of git (`.env.local` is ignored).
- To revoke an admin: `update public.profiles set role = 'viewer' where email = '…';` then they lose write access on their next request.
