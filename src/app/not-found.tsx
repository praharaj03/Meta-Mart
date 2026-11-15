import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main-content" className="page-shell grid place-items-center">
      <div className="panel p-10 text-center">
        <p className="eyebrow text-emerald-300 text-xs">404</p>
        <h1 className="text-3xl font-bold mt-4">We couldn’t find that page.</h1>
        <Link href="/shop" className="button-primary mt-6">
          Back to the collection
        </Link>
      </div>
    </main>
  );
}
