import Link from "next/link";
import { LogoMark } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-20 bg-ink text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm text-white/70 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <LogoMark size={26} />
            <span className="display text-lg text-white">bookmyfriend</span>
          </div>
          <p className="mt-3 display-italic text-base text-white/80">Company, by the hour.</p>
          <p className="mt-2">Verified people in your city for the moments you&apos;d rather not do alone. Always platonic.</p>
        </div>
        <div>
          <div className="font-bold text-white">Explore</div>
          <ul className="mt-2 space-y-1">
            <li><Link href="/companions?when=now" className="hover:text-white">Free right now</Link></li>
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
            <li>In an emergency, call <span className="font-bold text-marigold">112</span></li>
            <li>Feeling low? Tele-MANAS <span className="font-bold text-marigold">14416</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} Book My Friend · Kochi, Kerala · Strictly platonic companionship. No romantic or sexual services.
      </div>
    </footer>
  );
}
