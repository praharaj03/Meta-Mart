"use client";
import Link from "next/link";
export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main id="main-content" className="page-shell grid place-items-center">
      <div className="panel p-8 max-w-lg">
        <h1 className="text-2xl font-bold">
          Something interrupted your visit.
        </h1>
        <p className="muted mt-4">
          Please retry. If the problem continues, contact our team.
        </p>
        <div className="flex flex-wrap gap-3 mt-6">
          <button className="button-primary" onClick={reset}>
            Try again
          </button>
          <Link className="button-secondary" href="/contact">
            Get help
          </Link>
        </div>
      </div>
    </main>
  );
}
