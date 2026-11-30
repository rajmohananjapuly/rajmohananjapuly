# RAJMOHAN — Infinite Creative Library

A Next.js + Supabase starter for an immersive filmmaker portfolio and private content management studio.

## Included
- Cinematic responsive portfolio homepage with category portals and searchable project archive.
- Project detail pages.
- Admin sign-in using Supabase Auth.
- Admin project list, create/edit/delete, draft/published status and thumbnail upload.
- Supabase PostgreSQL schema, Row Level Security policies and public media bucket setup.
- Demo content when Supabase is not configured.

## Run locally
1. Install Node.js 20.9+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and anon key.
4. Run the SQL in `supabase/migrations/001_initial_schema.sql` in Supabase SQL Editor.
5. Create an Auth user in Supabase Authentication.
6. Add the matching profile row as an administrator:

```sql
insert into public.profiles(id, display_name, role)
values ('YOUR_AUTH_USER_UUID', 'Rajmohan', 'admin');
```

7. Run `npm run dev` and open http://localhost:3000.

## Important security note
Do not put the Supabase service-role key in `NEXT_PUBLIC_*` variables or browser code. The current admin uses Supabase Auth and RLS with the anon key. Restrict who can create Auth users in the Supabase dashboard.

## Current implementation boundaries
This is a working foundation, not yet the complete CMS specification. The first admin editor supports core project fields and image upload. Advanced multi-file galleries, credit/link repeaters, visual homepage editing, rich text pages, audit logs, and robust resumable large-video upload remain planned extensions. Large video hosting is best handled through Vimeo or a dedicated video platform; the included bucket limit is 500 MB.

## Deploy
Push the project to a private GitHub repository, import it into Vercel, add the environment variables from `.env.example`, and deploy. Apply the SQL migration to the linked Supabase project before enabling admin access.
