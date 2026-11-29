import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <div className="text-6xl">🫥</div>
      <h1 className="mt-4 text-2xl font-bold">We couldn&apos;t find that</h1>
      <p className="mt-2 text-muted">The page or profile you&apos;re looking for doesn&apos;t exist anymore.</p>
      <Link href="/companions" className="btn-primary mt-6">Browse companions</Link>
    </div>
  );
}
