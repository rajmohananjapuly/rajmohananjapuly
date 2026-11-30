import { LoginForm } from "@/components/admin/LoginForm";
import { isSupabaseConfigured } from "@/lib/env";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-[400px]">
        <p className="eyebrow mb-3 text-center">Rajmohan Tesseract</p>
        <h1 className="display text-center text-[32px] font-bold">Admin Studio</h1>
        <p className="mt-2 text-center text-[14px] text-paper-3">Sign in to manage projects, media and pages.</p>
        {!isSupabaseConfigured() ? (
          <div className="card mt-8 p-5 text-[14px] text-paper-2">Supabase is not configured. Copy <code>.env.example</code> to <code>.env.local</code> and set the project URL and anon key.</div>
        ) : (
          <LoginForm next={sp.next ?? "/admin"} initialError={sp.error} />
        )}
      </div>
    </main>
  );
}
