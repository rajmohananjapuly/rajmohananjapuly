import { signOut } from "@/lib/actions/auth";
export default function NotAuthorized() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card max-w-md p-8 text-center">
        <h1 className="display text-[26px] font-bold">Not authorized</h1>
        <p className="mt-2 text-[14.5px] text-paper-2">Your account is signed in but is not an administrator. Ask the site owner to promote it (see docs/ADMIN-SETUP.md), then sign in again.</p>
        <form action={signOut} className="mt-6"><button className="btn-ghost">Sign out</button></form>
      </div>
    </main>
  );
}
