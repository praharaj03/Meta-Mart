"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { fetchJSON, jsonRequest } from "@/lib/client";
import { SUPPORT_EMAIL } from "@/lib/store";
export default function Footer() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function subscribe(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    setError(false);
    try {
      const result = await fetchJSON<{ message: string }>(
        "/api/newsletter",
        jsonRequest({ email }),
      );
      setMessage(result.message);
      setEmail("");
    } catch (e) {
      setError(true);
      setMessage(e instanceof Error ? e.message : "Please try again later");
    } finally {
      setBusy(false);
    }
  }
  return (
    <footer className="border-t border-[#293441] bg-[#0c1219]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.2fr_.7fr_1.4fr]">
          <div>
            <Link href="/" className="text-2xl font-extrabold">
              Meta<span className="text-emerald-300">Mart</span>
            </Link>
            <p className="muted mt-4 max-w-xs text-sm leading-7">
              Thoughtful finds for everyday living. All prices in Indian rupees,
              inclusive of applicable taxes.
            </p>
            <a
              className="mt-4 block text-sm text-emerald-300 break-all"
              href={`mailto:${SUPPORT_EMAIL}`}
            >
              {SUPPORT_EMAIL}
            </a>
          </div>
          <nav
            aria-label="Footer navigation"
            className="grid content-start gap-3 text-sm"
          >
            <b className="mb-1">Explore</b>
            {[
              ["/shop", "Shop"],
              ["/orders", "Your orders"],
              ["/faq", "Delivery & returns"],
              ["/contact", "Contact us"],
            ].map(([href, label]) => (
              <Link className="muted hover:text-white" key={href} href={href}>
                {label}
              </Link>
            ))}
          </nav>
          <div>
            <h2 className="font-semibold">Good finds, in your inbox.</h2>
            <p className="muted mt-2 text-sm">
              Opt in to promotional news and offers. Confirm by email before
              you’re subscribed.
            </p>
            {process.env.NEXT_PUBLIC_RESEND_TEST_MODE !== "false" && (
              <p className="mt-2 text-xs text-amber-200/90">
                Demo newsletter: confirmation emails can be delivered only to
                the project owner’s test inbox.
              </p>
            )}
            <form onSubmit={subscribe} className="mt-4 flex flex-wrap gap-2">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                className="field flex-1 basis-44"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <button disabled={busy} className="button-primary">
                {busy ? "Sending…" : "Subscribe"}
              </button>
            </form>
            {message && (
              <p
                role={error ? "alert" : "status"}
                className={`mt-3 text-sm ${error ? "error" : "success"}`}
              >
                {message}
              </p>
            )}
          </div>
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-4 border-t border-[#293441] pt-6 text-xs muted">
          <p>© {new Date().getFullYear()} MetaMart · INR ₹</p>
          <div className="flex flex-wrap gap-5">
            <Link href="/privacy-policy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <button
              onClick={() =>
                window.dispatchEvent(new Event("metamart-cookie-settings"))
              }
            >
              Cookie preferences
            </button>
            <button
              aria-label="Back to top"
              onClick={() =>
                window.scrollTo({
                  top: 0,
                  behavior: window.matchMedia(
                    "(prefers-reduced-motion: reduce)",
                  ).matches
                    ? "instant"
                    : "smooth",
                })
              }
            >
              Back to top ↑
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
