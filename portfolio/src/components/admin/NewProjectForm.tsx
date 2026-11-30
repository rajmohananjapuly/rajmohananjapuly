"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Field, Input, Select, Spinner, useToast } from "@/components/ui";
import { createProject } from "@/lib/actions/projects";
import { slugify } from "@/lib/media";
import type { Category } from "@/types/database";

export function NewProjectForm({ categories, defaultCategory }: { categories: Category[]; defaultCategory?: string }) {
  const router = useRouter(); const toast = useToast();
  const [title, setTitle] = useState(""); const [slug, setSlug] = useState(""); const [touched, setTouched] = useState(false);
  const [category, setCategory] = useState(defaultCategory ?? categories[0]?.id ?? "");
  const [year, setYear] = useState<string>(String(new Date().getFullYear()));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await createProject({ title, slug: slug || slugify(title), category_id: category || null, year: year ? Number(year) : null });
      if (!r.ok) { setErrors(r.fieldErrors ?? {}); toast({ kind: "error", text: r.error }); return; }
      toast({ kind: "ok", text: "Project created. Add media, credits and details, then publish." });
      router.push(`/admin/projects/${r.data.id}`);
    });
  };
  return (
    <form onSubmit={submit} className="card max-w-xl space-y-4 p-6">
      <Field label="Title" error={errors.title}><Input autoFocus required value={title} onChange={(e) => { setTitle(e.target.value); if (!touched) setSlug(slugify(e.target.value)); }} placeholder="e.g. Berlin" /></Field>
      <Field label="URL slug" error={errors.slug} hint="Lowercase letters, numbers and hyphens. Appears in the project's web address."><Input value={slug} onChange={(e) => { setTouched(true); setSlug(e.target.value); }} placeholder="berlin" /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Category"><Select value={category} onChange={(e) => setCategory(e.target.value)}><option value="">No category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Field label="Year" error={errors.year}><Input type="number" min={1900} max={2100} value={year} onChange={(e) => setYear(e.target.value)} /></Field>
      </div>
      <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-ghost" onClick={() => router.back()}>Cancel</button><button className="btn-amber" disabled={pending || !title.trim()}>{pending && <Spinner />}Create and open editor</button></div>
    </form>
  );
}
