import Link from "next/link";
import { LogoMark } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-paper text-ink">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm text-muted md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <LogoMark size={26} />
            <span className="display text-lg text-ink">bookmyfriend</span>
          </div>
          <p className="mt-3 display-italic text-base text-ink/80">Company, by the hour.</p>
          <p className="mt-2">Verified people in your city for the moments you&apos;d rather not do alone. Always platonic.</p>
        </div>
        <div>
          <div className="font-bold text-ink">Explore</div>
          <ul className="mt-2 space-y-1">
            <li><Link href="/companions?when=now" className="hover:text-brand">Free right now</Link></li>
            <li><Link href="/companions?category=listener" className="hover:text-brand">Listeners</Link></li>
            <li><Link href="/companions?category=mentor" className="hover:text-brand">Mentors</Link></li>
            <li><Link href="/companions?category=plus-one" className="hover:text-brand">Event plus-ones</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-bold text-ink">Earn</div>
          <ul className="mt-2 space-y-1">
            <li><Link href="/become-a-friend" className="hover:text-brand">Become a friend</Link></li>
            <li><Link href="/dashboard" className="hover:text-brand">Companion dashboard</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-bold text-ink">Trust</div>
          <ul className="mt-2 space-y-1">
            <li><Link href="/safety" className="hover:text-brand">Safety &amp; community rules</Link></li>
            <li>In an emergency, call <span className="font-bold text-marigold">112</span></li>
            <li>Feeling low? Tele-MANAS <span className="font-bold text-marigold">14416</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} Book My Friend · Kochi, Kerala · Strictly platonic companionship. No romantic or sexual services.
      </div>
    </footer>
  );
}
