import { z } from "zod";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only").max(80);
const optionalText = (max: number) => z.string().trim().max(max).optional().nullable().transform((v) => (v ? v : null));
const optionalUrl = (pattern?: RegExp) =>
  z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || (/^https?:\/\//i.test(v) && (!pattern || pattern.test(v))), "Enter a valid URL");
const uuid = z.string().uuid();
const optionalUuid = uuid.optional().nullable().transform((v) => (v ? v : null));

export const projectSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  slug,
  category_id: optionalUuid,
  year: z.coerce.number().int().min(1900).max(2100).optional().nullable().or(z.literal("").transform(() => null)),
  short_description: optionalText(320),
  full_description: optionalText(50000),
  client: optionalText(160),
  production_company: optionalText(160),
  role: optionalText(160),
  collaborators: optionalText(2000),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  is_featured: z.coerce.boolean().default(false),
  show_on_homepage: z.coerce.boolean().default(true),
  display_order: z.coerce.number().int().default(0),
  display_size: z.enum(["small", "medium", "large", "wide", "tall"]).default("medium"),
  vimeo_url: optionalUrl(/vimeo\.com/i),
  youtube_url: optionalUrl(/youtube\.com|youtu\.be/i),
  hero_media_id: optionalUuid,
  thumbnail_media_id: optionalUuid,
  poster_media_id: optionalUuid,
  video_media_id: optionalUuid,
  og_media_id: optionalUuid,
  meta_title: optionalText(120),
  meta_description: optionalText(320),
});
export type ProjectInput = z.infer<typeof projectSchema>;

export const creditSchema = z.object({ role: z.string().trim().min(1).max(120), name: z.string().trim().min(1).max(160) });
export const linkSchema = z.object({
  label: z.string().trim().min(1).max(120),
  url: z.string().trim().regex(/^https?:\/\//i, "Enter a valid URL"),
  kind: z.enum(["external", "bts", "press", "watch"]).default("external"),
});
export const galleryItemSchema = z.object({ media_id: uuid, role: z.enum(["gallery", "bts"]).default("gallery"), caption: optionalText(300) });

export const categorySchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug,
  description: optionalText(1000),
  cover_media_id: optionalUuid,
  is_visible: z.coerce.boolean().default(true),
});

export const pageSchema = z.object({
  title: z.string().trim().min(1).max(160),
  slug,
  excerpt: optionalText(400),
  body: optionalText(100000),
  hero_media_id: optionalUuid,
  links: z.array(z.object({ label: z.string().trim().min(1).max(120), url: z.string().trim().regex(/^(https?:\/\/|mailto:|\/)/i) })).default([]),
  meta_title: optionalText(120),
  meta_description: optionalText(320),
  is_published: z.coerce.boolean().default(true),
  show_in_nav: z.coerce.boolean().default(true),
});

export const homepageSchema = z.object({
  opening_text: optionalText(300),
  intro_title: optionalText(160),
  intro_body: optionalText(2000),
  hero_media_id: optionalUuid,
  hero_vimeo_url: optionalUrl(/vimeo\.com|youtube\.com|youtu\.be/i),
  featured_project_ids: z.array(uuid).default([]),
  featured_category_ids: z.array(uuid).default([]),
});

export const siteSettingsSchema = z.object({
  site_title: z.string().trim().min(1).max(120),
  tagline: optionalText(200),
  contact_email: z.string().trim().email().optional().nullable().or(z.literal("").transform(() => null)),
  phone: optionalText(40),
  location: optionalText(120),
  social: z.record(z.string(), z.string().trim()).default({}),
  default_meta_title: optionalText(120),
  default_meta_description: optionalText(320),
  default_og_media_id: optionalUuid,
  footer_text: optionalText(300),
  analytics_id: optionalText(80),
});

export const profileSchema = z.object({
  display_name: z.string().trim().min(1).max(120),
  bio: optionalText(2000),
  avatar_url: optionalText(500),
});

export const mediaMetaSchema = z.object({
  file_name: z.string().trim().min(1).max(200),
  alt_text: optionalText(300),
  description: optionalText(1000),
});

export const registerMediaSchema = z.object({
  path: z.string().min(1).max(500),
  file_name: z.string().min(1).max(200),
  mime_type: z.string().min(1).max(100),
  size_bytes: z.number().int().nonnegative(),
  width: z.number().int().positive().optional().nullable(),
  height: z.number().int().positive().optional().nullable(),
  duration_seconds: z.number().nonnegative().optional().nullable(),
});
