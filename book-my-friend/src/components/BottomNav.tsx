import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

/** Phone-only tab bar. Desktop uses the top navigation. */
export async function BottomNav() {
  const user = await getCurrentUser();
  const isCompanion = !!user?.companionProfile;
  const items = [
    { href: "/", label: "Home", icon: "⌂" },
    { href: "/companions", label: "Explore", icon: "◎" },
    { href: isCompanion ? "/dashboard" : "/bookings", label: isCompanion ? "Requests" : "Bookings", icon: "▤" },
    { href: user ? "/profile" : "/login", label: user ? "Profile" : "Log in", icon: "◯" },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur md:hidden" aria-label="Primary">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map((it) => (
          <li key={it.href}>
            <Link href={it.href} className="flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold text-muted hover:text-ink">
              <span className="text-lg leading-none text-ink">{it.icon}</span>
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
