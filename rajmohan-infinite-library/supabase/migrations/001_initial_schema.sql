create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default 'Rajmohan',
 role text not null default 'admin' check (role in ('admin','editor')),
 created_at timestamptz not null default now()
);
create table if not exists public.categories (
 id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique,
 description text, cover_image text, sort_order int not null default 0, is_visible boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(), title text not null, slug text not null unique,
 category_id uuid references public.categories(id) on delete set null, year int,
 short_description text, description text, client text, production_company text, role text,
 thumbnail_url text, hero_media_url text, hero_media_type text not null default 'image' check(hero_media_type in ('image','video')),
 video_url text, external_url text, featured boolean not null default false,
 status text not null default 'draft' check(status in ('draft','published','archived')),
 sort_order int not null default 0, seo_title text, seo_description text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.media_assets (
 id uuid primary key default gen_random_uuid(), name text not null, storage_path text not null unique,
 public_url text, mime_type text, size_bytes bigint, alt_text text, description text,
 created_at timestamptz not null default now()
);
create table if not exists public.project_media (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 media_id uuid not null references public.media_assets(id) on delete cascade, media_role text not null default 'gallery', sort_order int not null default 0
);
create table if not exists public.project_credits (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 person_name text not null, credit_role text, sort_order int not null default 0
);
create table if not exists public.project_links (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 label text not null, url text not null, sort_order int not null default 0
);
create table if not exists public.pages (
 id uuid primary key default gen_random_uuid(), title text not null, slug text not null unique,
 content jsonb not null default '{}'::jsonb, is_published boolean not null default false,
 seo_title text, seo_description text, updated_at timestamptz not null default now()
);
create table if not exists public.homepage_settings (
 id int primary key default 1 check(id=1), intro_title text, intro_subtitle text,
 featured_project_ids uuid[] not null default '{}', hero_media_url text, updated_at timestamptz not null default now()
);
create table if not exists public.site_settings (
 key text primary key, value jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);
create index if not exists projects_public_sort_idx on public.projects(status,sort_order);
create index if not exists projects_category_idx on public.projects(category_id);
create index if not exists project_media_project_idx on public.project_media(project_id,sort_order);

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','editor'));
$$;
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.projects enable row level security;
alter table public.media_assets enable row level security;
alter table public.project_media enable row level security;
alter table public.project_credits enable row level security;
alter table public.project_links enable row level security;
alter table public.pages enable row level security;
alter table public.homepage_settings enable row level security;
alter table public.site_settings enable row level security;
create policy "Public read visible categories" on public.categories for select using(is_visible or public.is_admin());
create policy "Admins manage categories" on public.categories for all using(public.is_admin()) with check(public.is_admin());
create policy "Public read published projects" on public.projects for select using(status='published' or public.is_admin());
create policy "Admins manage projects" on public.projects for all using(public.is_admin()) with check(public.is_admin());
create policy "Admins manage media assets" on public.media_assets for all using(public.is_admin()) with check(public.is_admin());
create policy "Public read media for published projects" on public.project_media for select using(public.is_admin() or exists(select 1 from public.projects p where p.id=project_id and p.status='published'));
create policy "Admins manage project media" on public.project_media for all using(public.is_admin()) with check(public.is_admin());
create policy "Public read credits for published projects" on public.project_credits for select using(public.is_admin() or exists(select 1 from public.projects p where p.id=project_id and p.status='published'));
create policy "Admins manage credits" on public.project_credits for all using(public.is_admin()) with check(public.is_admin());
create policy "Public read links for published projects" on public.project_links for select using(public.is_admin() or exists(select 1 from public.projects p where p.id=project_id and p.status='published'));
create policy "Admins manage links" on public.project_links for all using(public.is_admin()) with check(public.is_admin());
create policy "Public read published pages" on public.pages for select using(is_published or public.is_admin());
create policy "Admins manage pages" on public.pages for all using(public.is_admin()) with check(public.is_admin());
create policy "Public read homepage settings" on public.homepage_settings for select using(true);
create policy "Admins manage homepage settings" on public.homepage_settings for all using(public.is_admin()) with check(public.is_admin());
create policy "Public read site settings" on public.site_settings for select using(true);
create policy "Admins manage site settings" on public.site_settings for all using(public.is_admin()) with check(public.is_admin());
create policy "Users read own profile" on public.profiles for select using(id=auth.uid() or public.is_admin());
create policy "Admins manage profiles" on public.profiles for all using(public.is_admin()) with check(public.is_admin());

insert into public.categories(name,slug,description,sort_order) values
('Films','films','Feature films and cinematic storytelling',1),
('Series','series','Long-form and episodic storytelling',2),
('Commercials','commercials','Brand films and campaigns',3),
('Post Production','post-production','Craft, finishing and visual effects',4),
('AI Experiments','ai-experiments','New creative technologies and visual experiments',5)
on conflict(slug) do nothing;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('portfolio-media','portfolio-media',true,524288000,array['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/quicktime','video/webm'])
on conflict(id) do nothing;
create policy "Public read portfolio media" on storage.objects for select using(bucket_id='portfolio-media');
create policy "Admins upload portfolio media" on storage.objects for insert with check(bucket_id='portfolio-media' and public.is_admin());
create policy "Admins update portfolio media" on storage.objects for update using(bucket_id='portfolio-media' and public.is_admin()) with check(bucket_id='portfolio-media' and public.is_admin());
create policy "Admins delete portfolio media" on storage.objects for delete using(bucket_id='portfolio-media' and public.is_admin());
