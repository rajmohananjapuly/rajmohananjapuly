import { supabase } from './supabase';
import { categories, demoProjects } from './demo-data';
import type { Project, Category } from './types';
export async function getPublicProjects(): Promise<Project[]> {
 if (!supabase) return demoProjects;
 const {data,error}=await supabase.from('projects').select('*, category:categories(*)').eq('status','published').order('sort_order');
 if(error) { console.error('Project fetch failed:',error.message); return demoProjects; }
 return (data ?? []) as Project[];
}
export async function getCategories(): Promise<Category[]> {
 if (!supabase) return categories;
 const {data,error}=await supabase.from('categories').select('*').eq('is_visible',true).order('sort_order');
 if(error) return categories;
 return (data ?? []) as Category[];
}
