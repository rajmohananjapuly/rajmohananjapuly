// Runs the migration + seed inside PGlite (real Postgres in WASM) with stubs for the
// Supabase `auth` and `storage` schemas, then asserts the RLS rules behave.
// Usage: npm run db:check
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const db = new PGlite();
process.on("unhandledRejection", (e) => { console.error("ERROR:", e?.message ?? e, e?.position ? "at position " + e.position : ""); process.exit(1); });
const q = (sql, params) => db.query(sql, params);
const one = async (sql, params) => (await q(sql, params)).rows[0];

// ---- Supabase stubs ----
await db.exec(`
  create schema if not exists auth;
  create schema if not exists storage;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
  create or replace function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
  alter table storage.objects enable row level security;
  do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
  do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
  grant usage on schema public, storage to anon, authenticated;
`);

const migDir = path.join(root, "supabase/migrations");
for (const f of readdirSync(migDir).filter((f) => f.endsWith(".sql")).sort()) {
  await db.exec(readFileSync(path.join(migDir, f), "utf8"));
  console.log("applied", f);
}
await db.exec(`grant select, insert, update, delete on all tables in schema public to anon, authenticated;
  grant select, insert, update, delete on storage.objects to anon, authenticated;`);
await db.exec(readFileSync(path.join(root, "supabase/seed.sql"), "utf8"));
console.log("applied seed.sql");

// ---- fixtures: an admin user, a viewer, a draft project with media ----
const adminId = "11111111-1111-1111-1111-111111111111";
const viewerId = "22222222-2222-2222-2222-222222222222";
await q(`insert into auth.users (id, email) values ($1, 'admin@example.com'), ($2, 'viewer@example.com')`, [adminId, viewerId]);
await q(`update public.profiles set role = 'admin' where id = $1`, [adminId]);
await q(`insert into public.media_assets (id, path, file_name, mime_type, type, size_bytes) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'x/secret.jpg', 'secret.jpg', 'image/jpeg', 'image', 10),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'x/public.jpg', 'public.jpg', 'image/jpeg', 'image', 10)`);
await q(`insert into public.projects (title, slug, status, hero_media_id) values ('Secret draft', 'secret-draft', 'draft', 'aaaaaaaa-0000-0000-0000-000000000001')`);
await q(`update public.projects set hero_media_id = 'aaaaaaaa-0000-0000-0000-000000000002' where slug = 'berlin'`);

const assert = (cond, msg) => { if (!cond) { console.error("FAIL:", msg); process.exitCode = 1; } else console.log("ok  :", msg); };
const as = async (role, sub, fn) => {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${sub ?? ""}', false);`);
  try { return await fn(); } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`); }
};

const published = Number((await one(`select count(*)::int as n from public.projects where status = 'published'`)).n);
await as("anon", null, async () => {
  assert(Number((await one(`select count(*)::int as n from public.projects`)).n) === published, "anon sees only published projects");
  assert(Number((await one(`select count(*)::int as n from public.projects where slug = 'secret-draft'`)).n) === 0, "anon cannot read a draft project");
  assert(Number((await one(`select count(*)::int as n from public.media_assets where path = 'x/secret.jpg'`)).n) === 0, "anon cannot read media used only by a draft");
  assert(Number((await one(`select count(*)::int as n from public.media_assets where path = 'x/public.jpg'`)).n) === 1, "anon can read media used by a published project");
  assert(Number((await one(`select count(*)::int as n from public.homepage_settings`)).n) === 1, "anon sees only the published homepage row");
  let denied = false; try { await q(`update public.projects set title = 'hacked' where slug = 'berlin'`); } catch { denied = true; }
  const t = (await one(`select title from public.projects where slug = 'berlin'`)).title;
  assert(denied || t === "Berlin", "anon cannot update a project");
  let ins = false; try { const r = await q(`insert into storage.objects (bucket_id, name) values ('media','x') returning id`); ins = r.rows.length > 0; } catch { ins = false; }
  assert(!ins, "anon cannot upload to the media bucket");
});
await as("authenticated", viewerId, async () => {
  assert(Number((await one(`select count(*)::int as n from public.projects where slug = 'secret-draft'`)).n) === 0, "non-admin user cannot read drafts");
  assert((await one(`select public.is_admin() as a`)).a === false, "is_admin() is false for a viewer");
});
await as("authenticated", adminId, async () => {
  assert((await one(`select public.is_admin() as a`)).a === true, "is_admin() is true for the admin");
  assert(Number((await one(`select count(*)::int as n from public.projects where slug = 'secret-draft'`)).n) === 1, "admin can read drafts");
  const ov = (await one(`select public.admin_overview() as o`)).o;
  assert(ov && ov.total >= published + 1, "admin_overview() returns counts");
  const dup = (await one(`select public.duplicate_project((select id from public.projects where slug = 'berlin')) as id`)).id;
  const dupRow = await one(`select slug, status, (select count(*) from public.project_credits where project_id = $1)::int as credits from public.projects where id = $1`, [dup]);
  assert(dupRow.slug === "berlin-copy" && dupRow.status === "draft" && dupRow.credits === 2, "duplicate_project copies credits as a draft");
  await q(`update public.homepage_settings set opening_text = 'New opening' where state = 'draft'`);
  await q(`select public.publish_homepage()`);
  assert((await one(`select opening_text from public.homepage_settings where state = 'published'`)).opening_text === "New opening", "publish_homepage() copies draft to published");
  const usage = await q(`select * from public.media_usage('aaaaaaaa-0000-0000-0000-000000000002')`);
  assert(usage.rows.some((r) => r.kind === "project"), "media_usage() reports where an asset is used");
  await q(`update public.projects set status = 'published' where slug = 'secret-draft'`);
  assert((await one(`select published_at from public.projects where slug = 'secret-draft'`)).published_at !== null, "publishing stamps published_at");
  const ids = (await q(`select id from public.categories order by display_order`)).rows.map((r) => r.id).reverse();
  await q(`select public.reorder_rows('categories', $1::uuid[])`, [ids]);
  assert((await one(`select slug from public.categories order by display_order limit 1`)).slug === "ai-experiments", "reorder_rows() rewrites display_order");
  let bad = false; try { await q(`insert into public.projects (title, slug) values ('x', 'Bad Slug!')`); } catch { bad = true; }
  assert(bad, "slug check constraint rejects invalid slugs");
});
await as("anon", null, async () => {
  assert(Number((await one(`select count(*)::int as n from public.media_assets where path = 'x/secret.jpg'`)).n) === 1, "media becomes public once its project is published");
});
console.log(process.exitCode ? "\nSOME CHECKS FAILED" : "\nALL CHECKS PASSED");
await db.close();
