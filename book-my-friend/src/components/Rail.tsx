import Link from "next/link";

export function Rail({
  eyebrow,
  title,
  href,
  children,
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="py-5">
      <div className="mx-auto mb-3 flex max-w-6xl items-end justify-between gap-4 px-4">
        <div>
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h2 className="mt-0.5 text-xl sm:text-2xl">{title}</h2>
        </div>
        {href && <Link href={href} className="text-sm font-semibold text-brand hover:underline">See all →</Link>}
      </div>
      <div className="mx-auto max-w-6xl px-4">
        <div className="rail">{children}</div>
      </div>
    </section>
  );
}
