import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { IconExplore, IconHome, IconInbox, IconTicket, IconUser } from "./Icons";

/** Phone-only tab bar. Desktop uses the top navigation. */
export async function BottomNav() {
  const user = await getCurrentUser();
  const isCompanion = !!user?.companionProfile;
  const items = [
    { href: "/", label: "Home", Icon: IconHome },
    { href: "/companions", label: "Explore", Icon: IconExplore },
    isCompanion ? { href: "/dashboard", label: "Requests", Icon: IconInbox } : { href: "/bookings", label: "Tickets", Icon: IconTicket },
    { href: user ? "/profile" : "/login", label: user ? "Profile" : "Log in", Icon: IconUser },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur md:hidden" aria-label="Primary">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link href={href} className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold text-muted hover:text-ink">
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
