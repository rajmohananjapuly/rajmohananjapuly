import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/lib/actions";
import { Avatar } from "./Avatar";
import { LogoMark, Wordmark } from "./Logo";
import { CityPicker } from "./CityPicker";
import { getCity } from "@/lib/city";

export async function Navbar() {
  const [user, city] = await Promise.all([getCurrentUser(), getCity()]);
  const isCompanion = !!user?.companionProfile;
  const isAdmin = user?.role === "ADMIN";

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark size={30} />
            <Wordmark className="hidden sm:inline" />
          </Link>
          <CityPicker city={city} compact />
        </div>

        <nav className="hidden items-center gap-1 md:flex">
          <Link href="/companions" className="btn-ghost">Explore</Link>
          <Link href="/safety" className="btn-ghost">Safety</Link>
          {isCompanion ? (
            <Link href="/dashboard" className="btn-ghost">My requests</Link>
          ) : (
            <Link href="/become-a-friend" className="btn-ghost">Earn as a friend</Link>
          )}
          {isAdmin && <Link href="/admin" className="btn-ghost text-brand">Admin</Link>}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link href="/bookings" className="btn-secondary hidden px-4 py-2 md:inline-flex">My bookings</Link>
              <Link href="/profile" title="My profile" className="flex items-center gap-2">
                <Avatar name={user.name} src={user.avatarUrl} size={34} />
              </Link>
              <form action={logout} className="hidden md:block">
                <button className="text-xs font-semibold text-muted hover:text-foreground">Log out</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="btn-primary px-4 py-2">Log in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
