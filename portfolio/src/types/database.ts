// Hand-maintained row types matching supabase/migrations/0001_init.sql.
// Regenerate with `supabase gen types typescript --linked > src/types/supabase.ts` if you prefer generated types.

export type ProjectStatus = "draft" | "published" | "archived";
export type MediaType = "image" | "video" | "other";
export type MediaRole = "hero" | "thumbnail" | "poster" | "gallery" | "video" | "bts" | "og";
export type UserRole = "admin" | "editor" | "viewer";
export type DisplaySize = "small" | "medium" | "large" | "wide" | "tall";

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  role: UserRole;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface MediaAsset {
  id: string;
  bucket: string;
  path: string;
  file_name: string;
  mime_type: string;
  type: MediaType;
  size_bytes: number;
  width: number | null;
  height: number | null;
  duration_seconds: number | null;
  alt_text: string | null;
  description: string | null;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  cover_media_id: string | null;
  display_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
  cover?: MediaAsset | null;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  category_id: string | null;
  year: number | null;
  short_description: string | null;
  full_description: string | null;
  client: string | null;
  production_company: string | null;
  role: string | null;
  collaborators: string | null;
  status: ProjectStatus;
  is_featured: boolean;
  show_on_homepage: boolean;
  display_order: number;
  display_size: DisplaySize;
  vimeo_url: string | null;
  youtube_url: string | null;
  hero_media_id: string | null;
  thumbnail_media_id: string | null;
  poster_media_id: string | null;
  video_media_id: string | null;
  og_media_id: string | null;
  meta_title: string | null;
  meta_description: string | null;
  published_at: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectMedia {
  id: string;
  project_id: string;
  media_id: string;
  role: MediaRole;
  caption: string | null;
  display_order: number;
  created_at: string;
  media?: MediaAsset | null;
}

export interface ProjectCredit {
  id: string;
  project_id: string;
  role: string;
  name: string;
  display_order: number;
  created_at: string;
}

export interface ProjectLink {
  id: string;
  project_id: string;
  label: string;
  url: string;
  kind: "external" | "bts" | "press" | "watch";
  display_order: number;
  created_at: string;
}

export interface ProjectFull extends Project {
  category: Category | null;
  hero: MediaAsset | null;
  thumbnail: MediaAsset | null;
  poster: MediaAsset | null;
  video: MediaAsset | null;
  og: MediaAsset | null;
  media: ProjectMedia[];
  credits: ProjectCredit[];
  links: ProjectLink[];
}

export interface PageLink { label: string; url: string }

export interface Page {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string | null;
  hero_media_id: string | null;
  links: PageLink[];
  meta_title: string | null;
  meta_description: string | null;
  is_published: boolean;
  display_order: number;
  show_in_nav: boolean;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
  hero?: MediaAsset | null;
}

export interface HomepageSettings {
  id: string;
  state: "draft" | "published";
  opening_text: string | null;
  intro_title: string | null;
  intro_body: string | null;
  hero_media_id: string | null;
  hero_vimeo_url: string | null;
  featured_project_ids: string[];
  featured_category_ids: string[];
  published_at: string | null;
  updated_by: string | null;
  updated_at: string;
  hero?: MediaAsset | null;
}

export interface SiteSettings {
  id: boolean;
  site_title: string;
  tagline: string | null;
  contact_email: string | null;
  phone: string | null;
  location: string | null;
  social: Record<string, string>;
  default_meta_title: string | null;
  default_meta_description: string | null;
  default_og_media_id: string | null;
  footer_text: string | null;
  analytics_id: string | null;
  updated_by: string | null;
  updated_at: string;
}

export interface AdminOverview {
  total: number; published: number; draft: number; archived: number; featured: number; media: number;
}
