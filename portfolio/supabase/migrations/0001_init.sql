-- =====================================================================
-- RAJMOHAN TESSERACT · CMS schema
-- Run in Supabase SQL editor or with `supabase db push`.
-- Idempotent where practical so it can be re-run on a fresh project.
-- =====================================================================

-- gen_random_uuid() is built into PostgreSQL 13+, so no extension is needed.

-- ---------- enums ----------
do $$ begin
  create type public.project_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.media_type as enum ('image', 'video', 'other');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.media_role as enum ('hero', 'thumbnail', 'poster', 'gallery', 'video', 'bts', 'og');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.user_role as enum ('admin', 'editor', 'viewer');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.display_size as enum ('small', 'medium', 'large', 'wide', 'tall');
exception when duplicate_object then null; end $$;

-- ---------- helpers ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text,
  role public.user_role not null default 'viewer',
  bio text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_role_idx on public.profiles (role);

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select p.role = 'admin' from public.profiles p where p.id = auth.uid()),
    false
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- New auth users get a profile row. Promote to admin with scripts/promote-admin.mjs or SQL.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1)))
  on conflict (id) do update set email = excluded.email;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- media assets ----------
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket text not null default 'media',
  path text not null unique,
  file_name text not null,
  mime_type text not null,
  type public.media_type not null default 'other',
  size_bytes bigint not null check (size_bytes >= 0 and size_bytes <= 5368709120),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  duration_seconds numeric check (duration_seconds is null or duration_seconds >= 0),
  alt_text text,
  description text,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists media_assets_type_idx on public.media_assets (type, created_at desc);
create index if not exists media_assets_name_idx on public.media_assets (lower(file_name));

-- ---------- categories ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text,
  cover_media_id uuid references public.media_assets (id) on delete set null,
  display_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists categories_order_idx on public.categories (display_order);

-- ---------- projects ----------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  category_id uuid references public.categories (id) on delete set null,
  year integer check (year is null or (year between 1900 and 2100)),
  short_description text check (short_description is null or char_length(short_description) <= 320),
  full_description text,
  client text,
  production_company text,
  role text,
  collaborators text,
  status public.project_status not null default 'draft',
  is_featured boolean not null default false,
  show_on_homepage boolean not null default true,
  display_order integer not null default 0,
  display_size public.display_size not null default 'medium',
  vimeo_url text check (vimeo_url is null or vimeo_url ~* '^https?://(www\.)?vimeo\.com/'),
  youtube_url text check (youtube_url is null or youtube_url ~* '^https?://(www\.|m\.)?(youtube\.com|youtu\.be)/'),
  hero_media_id uuid references public.media_assets (id) on delete set null,
  thumbnail_media_id uuid references public.media_assets (id) on delete set null,
  poster_media_id uuid references public.media_assets (id) on delete set null,
  video_media_id uuid references public.media_assets (id) on delete set null,
  og_media_id uuid references public.media_assets (id) on delete set null,
  meta_title text check (meta_title is null or char_length(meta_title) <= 120),
  meta_description text check (meta_description is null or char_length(meta_description) <= 320),
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_status_idx on public.projects (status, display_order);
create index if not exists projects_category_idx on public.projects (category_id, status, display_order);
create index if not exists projects_featured_idx on public.projects (is_featured) where status = 'published';
create index if not exists projects_updated_idx on public.projects (updated_at desc);

create or replace function public.projects_set_published_at()
returns trigger language plpgsql as $$
begin
  if new.status = 'published' and (old.status is distinct from 'published') then
    new.published_at = coalesce(new.published_at, now());
  end if;
  return new;
end $$;
drop trigger if exists projects_published_at on public.projects;
create trigger projects_published_at before update on public.projects
  for each row execute function public.projects_set_published_at();

-- ---------- project relations ----------
create table if not exists public.project_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  media_id uuid not null references public.media_assets (id) on delete cascade,
  role public.media_role not null default 'gallery',
  caption text,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (project_id, media_id, role)
);
create index if not exists project_media_project_idx on public.project_media (project_id, role, display_order);

create table if not exists public.project_credits (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  role text not null check (char_length(role) between 1 and 120),
  name text not null check (char_length(name) between 1 and 160),
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists project_credits_project_idx on public.project_credits (project_id, display_order);
create index if not exists project_credits_name_idx on public.project_credits (lower(name));

create table if not exists public.project_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 120),
  url text not null check (url ~* '^https?://'),
  kind text not null default 'external' check (kind in ('external', 'bts', 'press', 'watch')),
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists project_links_project_idx on public.project_links (project_id, display_order);

-- ---------- pages ----------
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 160),
  excerpt text,
  body text,
  hero_media_id uuid references public.media_assets (id) on delete set null,
  links jsonb not null default '[]'::jsonb,
  meta_title text,
  meta_description text,
  is_published boolean not null default true,
  display_order integer not null default 0,
  show_in_nav boolean not null default true,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- homepage (draft + published rows) ----------
create table if not exists public.homepage_settings (
  id uuid primary key default gen_random_uuid(),
  state text not null unique check (state in ('draft', 'published')),
  opening_text text,
  intro_title text,
  intro_body text,
  hero_media_id uuid references public.media_assets (id) on delete set null,
  hero_vimeo_url text,
  featured_project_ids uuid[] not null default '{}',
  featured_category_ids uuid[] not null default '{}',
  published_at timestamptz,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ---------- site settings (single row) ----------
create table if not exists public.site_settings (
  id boolean primary key default true check (id),
  site_title text not null default 'Rajmohan Anjapuly',
  tagline text,
  contact_email text,
  phone text,
  location text,
  social jsonb not null default '{}'::jsonb,
  default_meta_title text,
  default_meta_description text,
  default_og_media_id uuid references public.media_assets (id) on delete set null,
  footer_text text,
  analytics_id text,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ---------- updated_at triggers ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','media_assets','categories','projects','pages','homepage_settings','site_settings'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------- public visibility helpers ----------
create or replace function public.project_is_public(pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.projects p where p.id = pid and p.status = 'published');
$$;

-- A media asset is public only when something public references it.
create or replace function public.media_is_public(mid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select
    exists (select 1 from public.projects p where p.status = 'published'
            and mid in (p.hero_media_id, p.thumbnail_media_id, p.poster_media_id, p.video_media_id, p.og_media_id))
    or exists (select 1 from public.project_media pm join public.projects p on p.id = pm.project_id
               where pm.media_id = mid and p.status = 'published')
    or exists (select 1 from public.categories c where c.cover_media_id = mid and c.is_visible)
    or exists (select 1 from public.pages pg where pg.hero_media_id = mid and pg.is_published)
    or exists (select 1 from public.homepage_settings h where h.hero_media_id = mid and h.state = 'published')
    or exists (select 1 from public.site_settings s where s.default_og_media_id = mid)
    or exists (select 1 from public.profiles pr where pr.role = 'admin' and pr.avatar_url like '%' || (select path from public.media_assets where id = mid));
$$;

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.media_assets enable row level security;
alter table public.categories enable row level security;
alter table public.projects enable row level security;
alter table public.project_media enable row level security;
alter table public.project_credits enable row level security;
alter table public.project_links enable row level security;
alter table public.pages enable row level security;
alter table public.homepage_settings enable row level security;
alter table public.site_settings enable row level security;

-- profiles
drop policy if exists "profiles public read admins" on public.profiles;
create policy "profiles public read admins" on public.profiles for select using (role = 'admin' or id = auth.uid());
drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
drop policy if exists "profiles admin all" on public.profiles;
create policy "profiles admin all" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- media
drop policy if exists "media public read" on public.media_assets;
create policy "media public read" on public.media_assets for select using (public.media_is_public(id) or public.is_admin());
drop policy if exists "media admin write" on public.media_assets;
create policy "media admin write" on public.media_assets for all using (public.is_admin()) with check (public.is_admin());

-- categories
drop policy if exists "categories public read" on public.categories;
create policy "categories public read" on public.categories for select using (is_visible or public.is_admin());
drop policy if exists "categories admin write" on public.categories;
create policy "categories admin write" on public.categories for all using (public.is_admin()) with check (public.is_admin());

-- projects
drop policy if exists "projects public read" on public.projects;
create policy "projects public read" on public.projects for select using (status = 'published' or public.is_admin());
drop policy if exists "projects admin write" on public.projects;
create policy "projects admin write" on public.projects for all using (public.is_admin()) with check (public.is_admin());

-- project relations
drop policy if exists "project_media public read" on public.project_media;
create policy "project_media public read" on public.project_media for select using (public.project_is_public(project_id) or public.is_admin());
drop policy if exists "project_media admin write" on public.project_media;
create policy "project_media admin write" on public.project_media for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "project_credits public read" on public.project_credits;
create policy "project_credits public read" on public.project_credits for select using (public.project_is_public(project_id) or public.is_admin());
drop policy if exists "project_credits admin write" on public.project_credits;
create policy "project_credits admin write" on public.project_credits for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "project_links public read" on public.project_links;
create policy "project_links public read" on public.project_links for select using (public.project_is_public(project_id) or public.is_admin());
drop policy if exists "project_links admin write" on public.project_links;
create policy "project_links admin write" on public.project_links for all using (public.is_admin()) with check (public.is_admin());

-- pages
drop policy if exists "pages public read" on public.pages;
create policy "pages public read" on public.pages for select using (is_published or public.is_admin());
drop policy if exists "pages admin write" on public.pages;
create policy "pages admin write" on public.pages for all using (public.is_admin()) with check (public.is_admin());

-- homepage
drop policy if exists "homepage public read" on public.homepage_settings;
create policy "homepage public read" on public.homepage_settings for select using (state = 'published' or public.is_admin());
drop policy if exists "homepage admin write" on public.homepage_settings;
create policy "homepage admin write" on public.homepage_settings for all using (public.is_admin()) with check (public.is_admin());

-- site settings
drop policy if exists "site_settings public read" on public.site_settings;
create policy "site_settings public read" on public.site_settings for select using (true);
drop policy if exists "site_settings admin write" on public.site_settings;
create policy "site_settings admin write" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

-- ---------- storage bucket + policies ----------
-- Public bucket: published media must be fetchable by visitors. Unpublished project data stays
-- protected by RLS on the tables above; object paths are random UUIDs and are never listed publicly.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', true, 5368709120,
  array['image/jpeg','image/png','image/webp','image/gif','image/avif','image/svg+xml','video/mp4','video/webm','video/quicktime']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media bucket public read" on storage.objects;
create policy "media bucket public read" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "media bucket admin insert" on storage.objects;
create policy "media bucket admin insert" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media bucket admin update" on storage.objects;
create policy "media bucket admin update" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
drop policy if exists "media bucket admin delete" on storage.objects;
create policy "media bucket admin delete" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());

-- ---------- admin dashboard stats (one round trip) ----------
create or replace function public.admin_overview()
returns json language sql stable security definer set search_path = public as $$
  select case when public.is_admin() then json_build_object(
    'total', (select count(*) from public.projects),
    'published', (select count(*) from public.projects where status = 'published'),
    'draft', (select count(*) from public.projects where status = 'draft'),
    'archived', (select count(*) from public.projects where status = 'archived'),
    'featured', (select count(*) from public.projects where is_featured and status = 'published'),
    'media', (select count(*) from public.media_assets)
  ) else null end;
$$;
grant execute on function public.admin_overview() to authenticated;

-- ---------- publish helpers ----------
create or replace function public.publish_homepage()
returns void language plpgsql security definer set search_path = public as $$
declare d public.homepage_settings;
begin
  if not public.is_admin() then raise exception 'not authorized'; end if;
  select * into d from public.homepage_settings where state = 'draft';
  if not found then raise exception 'no draft homepage'; end if;
  insert into public.homepage_settings (state, opening_text, intro_title, intro_body, hero_media_id, hero_vimeo_url, featured_project_ids, featured_category_ids, published_at, updated_by)
  values ('published', d.opening_text, d.intro_title, d.intro_body, d.hero_media_id, d.hero_vimeo_url, d.featured_project_ids, d.featured_category_ids, now(), auth.uid())
  on conflict (state) do update set
    opening_text = excluded.opening_text, intro_title = excluded.intro_title, intro_body = excluded.intro_body,
    hero_media_id = excluded.hero_media_id, hero_vimeo_url = excluded.hero_vimeo_url,
    featured_project_ids = excluded.featured_project_ids, featured_category_ids = excluded.featured_category_ids,
    published_at = now(), updated_by = auth.uid();
end $$;
grant execute on function public.publish_homepage() to authenticated;

-- Where is a media asset used? Returned to the admin before deletion.
create or replace function public.media_usage(mid uuid)
returns table (kind text, label text, ref_id uuid)
language sql stable security definer set search_path = public as $$
  select 'project', p.title, p.id from public.projects p where mid in (p.hero_media_id, p.thumbnail_media_id, p.poster_media_id, p.video_media_id, p.og_media_id)
  union all
  select 'project gallery', p.title, p.id from public.project_media pm join public.projects p on p.id = pm.project_id where pm.media_id = mid
  union all
  select 'category', c.name, c.id from public.categories c where c.cover_media_id = mid
  union all
  select 'page', pg.title, pg.id from public.pages pg where pg.hero_media_id = mid
  union all
  select 'homepage', h.state, h.id from public.homepage_settings h where h.hero_media_id = mid
  union all
  select 'site settings', 'default share image', null::uuid from public.site_settings s where s.default_og_media_id = mid;
$$;
grant execute on function public.media_usage(uuid) to authenticated;

-- Duplicate a project with its relations (as a draft).
create or replace function public.duplicate_project(pid uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare src public.projects; nid uuid; base text; candidate text; n int := 2;
begin
  if not public.is_admin() then raise exception 'not authorized'; end if;
  select * into src from public.projects where id = pid;
  if not found then raise exception 'project not found'; end if;
  base := src.slug || '-copy'; candidate := base;
  while exists (select 1 from public.projects where slug = candidate) loop
    candidate := base || '-' || n; n := n + 1;
  end loop;
  insert into public.projects (title, slug, category_id, year, short_description, full_description, client, production_company, role, collaborators,
    status, is_featured, show_on_homepage, display_order, display_size, vimeo_url, youtube_url, hero_media_id, thumbnail_media_id, poster_media_id,
    video_media_id, og_media_id, meta_title, meta_description, created_by, updated_by)
  values (src.title || ' (copy)', candidate, src.category_id, src.year, src.short_description, src.full_description, src.client, src.production_company,
    src.role, src.collaborators, 'draft', false, src.show_on_homepage, src.display_order + 1, src.display_size, src.vimeo_url, src.youtube_url,
    src.hero_media_id, src.thumbnail_media_id, src.poster_media_id, src.video_media_id, src.og_media_id, src.meta_title, src.meta_description,
    auth.uid(), auth.uid())
  returning id into nid;
  insert into public.project_media (project_id, media_id, role, caption, display_order) select nid, media_id, role, caption, display_order from public.project_media where project_id = pid;
  insert into public.project_credits (project_id, role, name, display_order) select nid, role, name, display_order from public.project_credits where project_id = pid;
  insert into public.project_links (project_id, label, url, kind, display_order) select nid, label, url, kind, display_order from public.project_links where project_id = pid;
  return nid;
end $$;
grant execute on function public.duplicate_project(uuid) to authenticated;

-- Reorder helper: accepts ordered ids, writes display_order in one statement.
create or replace function public.reorder_rows(tbl text, ids uuid[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorized'; end if;
  if tbl not in ('projects', 'categories', 'pages', 'project_media', 'project_credits', 'project_links') then raise exception 'bad table'; end if;
  execute format('update public.%I t set display_order = s.ord from unnest($1) with ordinality as s(id, ord) where t.id = s.id', tbl) using ids;
end $$;
grant execute on function public.reorder_rows(text, uuid[]) to authenticated;
