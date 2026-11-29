export function SetupNotice() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="card max-w-lg p-8">
        <p className="eyebrow">Setup required</p>
        <h1 className="display mt-2 text-[28px] font-bold">Connect Supabase to see the site</h1>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-[14.5px] text-paper-2">
          <li>Create a Supabase project and run <code>supabase/migrations/0001_init.sql</code> then <code>supabase/seed.sql</code>.</li>
          <li>Copy <code>.env.example</code> to <code>.env.local</code> and fill in the project URL and anon key.</li>
          <li>Restart the dev server. Full steps are in <code>docs/SETUP.md</code>.</li>
        </ol>
      </div>
    </main>
  );
}
