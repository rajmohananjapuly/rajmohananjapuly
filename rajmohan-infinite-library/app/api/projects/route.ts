import { NextResponse } from 'next/server';
import { getPublicProjects } from '@/lib/data';
export async function GET(){return NextResponse.json(await getPublicProjects(),{headers:{'Cache-Control':'public, s-maxage=60, stale-while-revalidate=300'}})}
