import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { Avatar } from "./Avatar";

export async function Navbar() {
  const user = await getCurrentUser();
  const isCompanion = !!user?.companionProfile;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white">🤍</span>
          <span>
            Book<span className="text-brand">My</span>Friend
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Link href="/companions" className="btn-ghost">Find a friend</Link>
          <Link href="/safety" className="btn-ghost">Safety</Link>
          {isCompanion ? (
            <Link href="/dashboard" className="btn-ghost">My requests</Link>
          ) : (
            <Link href="/become-a-friend" className="btn-ghost">Become a friend</Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link href="/bookings" className="btn-secondary hidden sm:inline-flex">My bookings</Link>
              <div className="flex items-center gap-2">
                <Avatar name={user.name} size={36} />
                <form action={logout}>
                  <button className="text-xs text-muted hover:text-foreground">Log out</button>
                </form>
              </div>
            </>
          ) : (
            <Link href="/login" className="btn-primary">Log in</Link>
          )}
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-t border-border px-4 py-2 md:hidden">
        <Link href="/companions" className="chip">Find a friend</Link>
        <Link href="/bookings" className="chip">My bookings</Link>
        <Link href="/safety" className="chip">Safety</Link>
        <Link href={isCompanion ? "/dashboard" : "/become-a-friend"} className="chip">
          {isCompanion ? "My requests" : "Become a friend"}
        </Link>
      </nav>
    </header>
  );
}
