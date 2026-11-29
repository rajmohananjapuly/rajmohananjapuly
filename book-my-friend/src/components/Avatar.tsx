import Image from "next/image";
import { hueFor, initials } from "@/lib/format";

export function Avatar({
  name,
  src,
  size = 48,
  className = "",
}: {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
}) {
  if (src) {
    return (
      <span
        className={`relative inline-block shrink-0 overflow-hidden rounded-full ring-2 ring-white ${className}`}
        style={{ width: size, height: size }}
      >
        <Image src={src} alt={name} fill sizes={`${size}px`} className="object-cover" />
      </span>
    );
  }
  const hue = hueFor(name);
  return (
    <div
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full font-bold text-white ring-2 ring-white ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `linear-gradient(135deg, hsl(${hue} 80% 58%), hsl(${(hue + 50) % 360} 80% 48%))`,
      }}
    >
      {initials(name)}
    </div>
  );
}
