import { hueFor, initials } from "@/lib/format";

export function Avatar({ name, size = 48, className = "" }: { name: string; size?: number; className?: string }) {
  const hue = hueFor(name);
  return (
    <div
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full font-semibold text-white ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue + 40) % 360} 70% 45%))`,
      }}
    >
      {initials(name)}
    </div>
  );
}
