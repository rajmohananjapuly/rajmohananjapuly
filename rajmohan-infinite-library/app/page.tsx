import LibraryExperience from '@/components/LibraryExperience';
import { getCategories, getPublicProjects } from '@/lib/data';
export const revalidate=60;
export default async function Home(){const [projects,categories]=await Promise.all([getPublicProjects(),getCategories()]);return <LibraryExperience projects={projects} categories={categories}/>}
