import Link from "next/link";
export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 pt-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="display mt-2 text-[40px] font-bold">This reel doesn't exist.</h1>
      <p className="mt-2 max-w-md text-paper-2">The page may have been unpublished or moved.</p>
      <Link href="/" className="btn-primary mt-8">Back to the start</Link>
    </div>
  );
}
