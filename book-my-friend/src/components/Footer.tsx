import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-20 bg-ink text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm text-white/70 md:grid-cols-4">
        <div>
          <div className="display text-lg font-extrabold text-white">Book My Friend</div>
          <p className="mt-2">Real people. Real time. Zero awkward. Verified, platonic company by the hour.</p>
        </div>
        <div>
          <div className="font-bold text-white">Explore</div>
          <ul className="mt-2 space-y-1">
            <li><Link href="/companions" className="hover:text-white">Find a friend</Link></li>
            <li><Link href="/companions?category=listener" className="hover:text-white">Listeners</Link></li>
            <li><Link href="/companions?category=mentor" className="hover:text-white">Mentors</Link></li>
            <li><Link href="/companions?category=plus-one" className="hover:text-white">Event plus-ones</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-bold text-white">Earn</div>
          <ul className="mt-2 space-y-1">
            <li><Link href="/become-a-friend" className="hover:text-white">Become a friend</Link></li>
            <li><Link href="/dashboard" className="hover:text-white">Companion dashboard</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-bold text-white">Trust</div>
          <ul className="mt-2 space-y-1">
            <li><Link href="/safety" className="hover:text-white">Safety &amp; community rules</Link></li>
            <li>In an emergency, call <span className="font-bold text-lime">112</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} Book My Friend · Strictly platonic companionship. No romantic or sexual services.
      </div>
    </footer>
  );
}
