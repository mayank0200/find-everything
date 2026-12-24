import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
      <div className="text-6xl font-extrabold text-brand">404</div>
      <h1 className="text-2xl font-extrabold text-ink">Page not found</h1>
      <p className="text-sm text-ink-muted">We couldn’t find that Jaipur page — explore everything else right here.</p>
      <Link href="/" className="inline-flex px-6 py-3 rounded-full bg-brand text-white text-sm font-bold shadow-red">
        Back to Home
      </Link>
    </div>
  );
}
