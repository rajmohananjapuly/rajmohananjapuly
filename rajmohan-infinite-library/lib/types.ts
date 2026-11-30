export type Category = { id: string; name: string; slug: string; description?: string | null; cover_image?: string | null; sort_order: number; is_visible: boolean };
export type Project = {
  id: string; title: string; slug: string; category_id?: string | null; category?: Category | null;
  year?: number | null; short_description?: string | null; description?: string | null;
  client?: string | null; production_company?: string | null; role?: string | null;
  thumbnail_url?: string | null; hero_media_url?: string | null; hero_media_type?: 'image'|'video';
  video_url?: string | null; external_url?: string | null; featured: boolean; status: 'draft'|'published'|'archived'; sort_order: number;
  created_at?: string; updated_at?: string;
};
