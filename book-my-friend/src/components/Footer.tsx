import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-muted md:grid-cols-4">
        <div>
          <div className="font-bold text-foreground">Book My Friend</div>
          <p className="mt-2">Human connection, by the hour. Verified, platonic, and always on your terms.</p>
        </div>
        <div>
          <div className="font-semibold text-foreground">Explore</div>
          <ul className="mt-2 space-y-1">
            <li><Link href="/companions">Find a friend</Link></li>
            <li><Link href="/companions?category=listener">Listeners</Link></li>
            <li><Link href="/companions?category=mentor">Mentors</Link></li>
            <li><Link href="/companions?category=plus-one">Event plus-ones</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-semibold text-foreground">Earn</div>
          <ul className="mt-2 space-y-1">
            <li><Link href="/become-a-friend">Become a friend</Link></li>
            <li><Link href="/dashboard">Companion dashboard</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-semibold text-foreground">Trust</div>
          <ul className="mt-2 space-y-1">
            <li><Link href="/safety">Safety &amp; community rules</Link></li>
            <li>In an emergency, call <span className="font-semibold text-foreground">112</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} Book My Friend · Strictly platonic companionship. No romantic or sexual services.
      </div>
    </footer>
  );
}
