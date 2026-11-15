"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductImage from "@/components/ProductImage";
import OrderSummary from "@/components/OrderSummary";
import { useCart } from "@/context/CartContext";
import { useCartQuote } from "@/context/useCartQuote";
import { formatINR } from "@/lib/currency";
import { fetchJSON, jsonRequest } from "@/lib/client";
import { Quote } from "@/types/store";
export default function CartPage() {
  const { items, updateQuantity, removeItem, hydrated, restoreItems } =
    useCart();
  const quote = useCartQuote(items, hydrated, restoreItems);
  const cartQuote = quote.previewQuote;
  const [code, setCode] = useState("");
  const [couponError, setCouponError] = useState("");
  const [busy, setBusy] = useState(false);
  async function apply(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setCouponError("");
    try {
      const result = await fetchJSON<Quote>(
        "/api/coupons",
        jsonRequest({
          code,
          items: items.map(({ id, quantity }) => ({ id, quantity })),
        }),
      );
      quote.setCoupon(result.couponCode, result);
    } catch (e) {
      setCouponError(e instanceof Error ? e.message : "Unable to apply coupon");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Navbar />
      <main id="main-content" className="page-shell">
        <p className="eyebrow text-xs text-emerald-300">Your selection</p>
        <h1 className="display-font text-4xl font-bold mt-3 mb-8">
          Shopping cart
        </h1>
        {!hydrated ? (
          <p role="status">Restoring your cart…</p>
        ) : items.length === 0 ? (
          <div className="panel text-center p-12">
            <h2 className="text-2xl font-bold">Your cart is waiting.</h2>
            <p className="muted my-4">
              Find something you’ll love using every day.
            </p>
            <Link href="/shop" className="button-primary">
              Explore the collection
            </Link>
          </div>
        ) : (
          <div className="grid items-start gap-7 lg:grid-cols-[1fr_360px]">
            <div className="space-y-4">
              {items.map((item) => (
                <article key={item.id} className="panel p-4 flex gap-4">
                  <Link
                    href={`/products/${item.id}`}
                    className="shrink-0 w-20 sm:w-28"
                  >
                    <ProductImage
                      src={item.image}
                      alt={item.name}
                      className="aspect-square rounded-xl object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      className="font-semibold break-words hover:text-emerald-300"
                      href={`/products/${item.id}`}
                    >
                      {item.name}
                    </Link>
                    <p className="muted text-sm mt-1">
                      {formatINR(
                        cartQuote?.items.find((i) => i.id === item.id)?.price ??
                          item.price,
                      )}{" "}
                      each
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
                      <div className="flex items-center gap-2">
                        <button
                          className="icon-button"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                          aria-label={`Decrease quantity of ${item.name}`}
                        >
                          −
                        </button>
                        <span
                          aria-live="polite"
                          className="min-w-7 text-center"
                        >
                          {item.quantity}
                        </span>
                        <button
                          className="icon-button"
                          disabled={item.quantity >= 99}
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="text-sm text-rose-300 min-h-11 px-2"
                        onClick={() => removeItem(item.id)}
                      >
                        Remove
                      </button>
                      <b>
                        {formatINR(
                          (cartQuote?.items.find((i) => i.id === item.id)
                            ?.price ?? item.price) * item.quantity,
                        )}
                      </b>
                    </div>
                  </div>
                </article>
              ))}
              <Link
                href="/shop"
                className="inline-block text-sm text-emerald-300 py-3"
              >
                ← Continue shopping
              </Link>
            </div>
            <aside className="panel p-5 sm:p-6 lg:sticky lg:top-28">
              <h2 className="font-bold text-xl mb-5">Order summary</h2>
              {cartQuote && (
                <div aria-live="polite" aria-atomic="true">
                  <OrderSummary quote={cartQuote} />
                </div>
              )}
              {quote.error && (
                <p role="alert" className="error">
                  {quote.error}
                </p>
              )}
              <form
                onSubmit={apply}
                className="border-t border-[#293441] mt-6 pt-5"
              >
                <label className="field-label" htmlFor="cart-coupon">
                  Have a coupon?
                </label>
                <div className="flex gap-2">
                  <input
                    id="cart-coupon"
                    value={code}
                    maxLength={40}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="field flex-1"
                    placeholder="Coupon code"
                  />
                  <button
                    disabled={busy || !code.trim()}
                    className="button-secondary px-3"
                  >
                    {busy ? "…" : "Apply"}
                  </button>
                </div>
              </form>
              {quote.couponCode && (
                <p className="text-sm mt-3 text-emerald-300">
                  {quote.couponCode}
                  <button
                    className="ml-3 underline"
                    onClick={() => quote.setCoupon("")}
                  >
                    Remove coupon
                  </button>
                </p>
              )}
              {couponError && (
                <p role="alert" className="error text-sm mt-3">
                  {couponError}
                </p>
              )}
              {cartQuote && !quote.error && (
                <Link href="/checkout" className="button-primary w-full mt-6">
                  Continue to checkout →
                </Link>
              )}
              <p className="muted text-xs mt-4">
                Secure card payment through Stripe. Delivery and discounts are
                verified before payment.
              </p>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
