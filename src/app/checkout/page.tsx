"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import OrderSummary from "@/components/OrderSummary";
import { useCart } from "@/context/CartContext";
import { useCartQuote } from "@/context/useCartQuote";
import { useAppAuth } from "@/context/AppAuthContext";
import { fetchJSON, jsonRequest } from "@/lib/client";
import { formatINR } from "@/lib/currency";
const EMPTY = {
  name: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};
const fields: {
  name: keyof typeof EMPTY;
  label: string;
  autoComplete: string;
  type?: string;
  pattern?: string;
  maxLength: number;
}[] = [
  {
    name: "name",
    label: "Recipient name",
    autoComplete: "shipping name",
    maxLength: 120,
  },
  {
    name: "phone",
    label: "Indian mobile number",
    autoComplete: "shipping tel",
    type: "tel",
    pattern: "(\\+91[ -]?)?[6-9][0-9]{9}",
    maxLength: 14,
  },
  {
    name: "address",
    label: "Street address",
    autoComplete: "shipping street-address",
    maxLength: 300,
  },
  {
    name: "city",
    label: "City",
    autoComplete: "shipping address-level2",
    maxLength: 100,
  },
  {
    name: "state",
    label: "State / Union territory",
    autoComplete: "shipping address-level1",
    maxLength: 100,
  },
  {
    name: "pincode",
    label: "PIN code",
    autoComplete: "shipping postal-code",
    pattern: "[1-9][0-9]{5}",
    maxLength: 6,
  },
];
export default function CheckoutPage() {
  const cart = useCart();
  const quote = useCartQuote(cart.items, cart.hydrated, cart.restoreItems);
  const { user, isLoaded } = useAppAuth();
  const [form, setForm] = useState(EMPTY);
  const [restored, setRestored] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<{ fingerprint: string; id: string } | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const draft = JSON.parse(
          sessionStorage.getItem("metamart_checkout_draft_v2") || "{}",
        );
        setForm(
          Object.fromEntries(
            Object.keys(EMPTY).map((key) => [
              key,
              typeof draft[key] === "string" ? draft[key] : "",
            ]),
          ) as typeof EMPTY,
        );
      } catch {}
      setRestored(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    if (restored) {
      try {
        sessionStorage.setItem(
          "metamart_checkout_draft_v2",
          JSON.stringify(form),
        );
      } catch {}
    }
  }, [form, restored]);
  async function pay(e: FormEvent) {
    e.preventDefault();
    if (!quote.quote || busy) return;
    setBusy(true);
    setError("");
    try {
      const fingerprint = JSON.stringify({
        items: cart.items.map(({ id, quantity }) => ({ id, quantity })),
        address: form,
        couponCode: quote.couponCode,
        expectedTotal: quote.quote.total,
      });
      if (!request.current || request.current.fingerprint !== fingerprint)
        request.current = { fingerprint, id: crypto.randomUUID() };
      const result = await fetchJSON<{ url: string }>(
        "/api/create-order",
        jsonRequest({
          ...JSON.parse(fingerprint),
          requestId: request.current.id,
        }),
      );
      window.location.assign(result.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to start payment");
      setBusy(false);
    }
  }
  return (
    <>
      <Navbar />
      <main id="main-content" className="page-shell">
        <Link className="text-sm text-emerald-300" href="/cart">
          ← Back to cart
        </Link>
        <h1 className="display-font text-4xl font-bold mt-4 mb-8">Checkout</h1>
        {!cart.hydrated || !restored || !isLoaded ? (
          <p role="status">Restoring checkout…</p>
        ) : !cart.items.length ? (
          <div className="panel p-10">
            <p>Your cart is empty.</p>
            <Link href="/shop" className="button-primary mt-5">
              Browse products
            </Link>
          </div>
        ) : (
          <form
            onSubmit={pay}
            className="grid items-start gap-7 lg:grid-cols-[1fr_360px]"
          >
            <div className="space-y-6">
              <section className="panel p-5 sm:p-7">
                <h2 className="text-xl font-bold mb-2">
                  Where should we deliver?
                </h2>
                <p className="muted text-sm mb-6">
                  Order updates go to {user?.primaryEmailAddress?.emailAddress}.
                  Delivery is currently available within India.
                </p>
                <div className="grid sm:grid-cols-2 gap-5">
                  {fields.map((field) => (
                    <div
                      key={field.name}
                      className={
                        field.name === "address" ? "sm:col-span-2" : ""
                      }
                    >
                      <label htmlFor={field.name} className="field-label">
                        {field.label}
                      </label>
                      <input
                        id={field.name}
                        name={field.name}
                        type={field.type || "text"}
                        autoComplete={field.autoComplete}
                        required
                        pattern={field.pattern}
                        maxLength={field.maxLength}
                        inputMode={
                          field.name === "pincode" || field.name === "phone"
                            ? "numeric"
                            : "text"
                        }
                        value={form[field.name]}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            [field.name]: e.target.value,
                          }))
                        }
                        className="field"
                      />
                    </div>
                  ))}
                </div>
              </section>
              <section className="panel p-5 sm:p-7">
                <h2 className="font-bold text-xl mb-3">Payment</h2>
                {process.env.NEXT_PUBLIC_DEMO_MODE !== "false" && (
                  <p className="text-emerald-200 text-sm mb-3">
                    Showcase checkout · Stripe test mode
                  </p>
                )}
                <p className="text-sm muted leading-7">
                  Pay securely by card on Stripe. Card details are entered
                  directly on Stripe’s checkout.
                </p>
                <p className="mt-3 text-sm text-slate-400">
                  UPI is not available yet.
                </p>
              </section>
            </div>
            <aside className="panel p-5 sm:p-6 lg:sticky lg:top-28">
              <h2 className="font-bold text-xl mb-5">Your order</h2>
              {quote.loading ? (
                <p role="status">Verifying prices…</p>
              ) : quote.error ? (
                <p role="alert" className="error">
                  {quote.error}{" "}
                  <Link href="/cart" className="underline">
                    Update cart
                  </Link>
                </p>
              ) : (
                quote.quote && <OrderSummary quote={quote.quote} />
              )}
              {error && (
                <p role="alert" className="error mt-4 text-sm">
                  {error}
                </p>
              )}
              <button
                disabled={busy || quote.loading || !quote.quote || !user}
                className="button-primary w-full mt-6"
              >
                {busy
                  ? "Opening secure payment…"
                  : quote.quote
                    ? `Pay ${formatINR(quote.quote.total)} →`
                    : "Pay securely"}
              </button>
              <p className="muted mt-4 text-xs leading-6">
                By placing an order you agree to our{" "}
                <Link href="/terms" className="underline">
                  terms
                </Link>
                . Prices and availability are checked again before payment.
              </p>
            </aside>
          </form>
        )}
      </main>
      <Footer />
    </>
  );
}
