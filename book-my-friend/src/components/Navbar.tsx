import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { Avatar } from "./Avatar";

export async function Navbar() {
  const user = await getCurrentUser();
  const isCompanion = !!user?.companionProfile;
  const isAdmin = user?.role === "ADMIN";

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="display flex items-center gap-2 text-lg font-extrabold">
          <span className="grid h-9 w-9 place-items-center rounded-2xl bg-gradient-to-br from-brand to-violet text-white shadow-md shadow-brand/30">
            ✦
          </span>
          <span>
            Book<span className="gradient-text">My</span>Friend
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
          {isAdmin && <Link href="/admin" className="btn-ghost text-brand">Admin</Link>}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link href="/bookings" className="btn-secondary hidden px-4 py-2 sm:inline-flex">My bookings</Link>
              <div className="flex items-center gap-2">
                <Link href="/profile" title="My profile">
                  <Avatar name={user.name} src={user.avatarUrl} size={36} />
                </Link>
                <form action={logout}>
                  <button className="text-xs font-semibold text-muted hover:text-foreground">Log out</button>
                </form>
              </div>
            </>
          ) : (
            <Link href="/login" className="btn-primary px-4 py-2">Log in</Link>
          )}
        </div>
      </div>
      <nav className="flex gap-2 overflow-x-auto px-4 pb-3 md:hidden">
        <Link href="/companions" className="chip whitespace-nowrap">🔍 Find a friend</Link>
        <Link href="/bookings" className="chip whitespace-nowrap">📅 My bookings</Link>
        <Link href="/safety" className="chip whitespace-nowrap">🛡 Safety</Link>
        <Link href={isCompanion ? "/dashboard" : "/become-a-friend"} className="chip whitespace-nowrap">
          {isCompanion ? "📥 My requests" : "💸 Become a friend"}
        </Link>
        {user && <Link href="/profile" className="chip whitespace-nowrap">👤 Profile</Link>}
        {isAdmin && <Link href="/admin" className="chip chip-active whitespace-nowrap">🛠 Admin</Link>}
      </nav>
    </header>
  );
}
