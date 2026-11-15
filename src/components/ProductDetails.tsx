"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { ProductView, ReviewView } from "@/types/store";
import ProductImage from "./ProductImage";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAppAuth } from "@/context/AppAuthContext";
import { formatINR } from "@/lib/currency";
import { fetchJSON, jsonRequest } from "@/lib/client";
export default function ProductDetails({
  product,
  reviews: initialReviews,
}: {
  product: ProductView;
  reviews: ReviewView[];
}) {
  const [active, setActive] = useState(0);
  const [reviews, setReviews] = useState(initialReviews);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const cart = useCart();
  const wishlist = useWishlist();
  const { user } = useAppAuth();
  const images = product.images?.length ? product.images : [product.image];
  const saved = wishlist.has(product._id);
  async function review(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fetchJSON(
        "/api/reviews",
        jsonRequest({ productId: product._id, rating, comment }),
      );
      const result = await fetchJSON<{ reviews: ReviewView[] }>(
        `/api/products/${product._id}`,
      );
      setReviews(result.reviews);
      setComment("");
      setMessage("Your verified review has been saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save review");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div>
          <div className="panel overflow-hidden">
            <ProductImage
              src={images[active]}
              alt={`${product.name}, image ${active + 1}`}
              priority
              className="aspect-square w-full object-contain bg-[#19232e]"
            />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-3">
            {images.slice(0, 8).map((image, index) => (
              <button
                key={index}
                onClick={() => setActive(index)}
                aria-label={`Show product image ${index + 1}`}
                aria-pressed={active === index}
                className={`rounded-xl overflow-hidden border-2 ${active === index ? "border-emerald-300" : "border-transparent"}`}
              >
                <ProductImage
                  src={image}
                  alt=""
                  className="aspect-square w-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="eyebrow text-xs text-emerald-300">{product.category}</p>
          <h1 className="display-font mt-3 text-3xl sm:text-5xl font-bold">
            {product.name}
          </h1>
          <p className="muted mt-4 text-sm">
            {reviews.length
              ? `${(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)} / 5 · ${reviews.length} reviews`
              : "No reviews yet"}
          </p>
          <div className="flex flex-wrap items-baseline gap-3 mt-6">
            <b className="text-4xl">{formatINR(product.price)}</b>
            {product.originalPrice > product.price && (
              <s className="muted">{formatINR(product.originalPrice)}</s>
            )}
          </div>
          <p className="muted mt-2 text-xs">
            Inclusive of applicable taxes · INR
          </p>
          <p className="text-slate-300 leading-8 mt-6 whitespace-pre-line">
            {product.description ||
              "Contact our team for more details about this product."}
          </p>
          <p className="mt-5 text-sm text-emerald-300">
            {product.stock === 0
              ? "Currently out of stock"
              : product.stock != null && product.stock < 10
                ? `Only ${product.stock} left`
                : "Availability confirmed at checkout"}
          </p>
          <div className="flex flex-wrap gap-3 mt-7">
            <button
              className="button-primary flex-1"
              disabled={product.stock === 0}
              onClick={() => {
                cart.addToCart({
                  id: product._id,
                  name: product.name,
                  price: product.price,
                  image: product.image,
                });
                setMessage("Added to your cart.");
              }}
            >
              Add to cart
            </button>
            <button
              className="button-secondary"
              aria-pressed={saved}
              onClick={() => wishlist.toggle({ ...product, id: product._id })}
            >
              {saved ? "Saved ♥" : "Save ♡"}
            </button>
            <Link className="button-secondary" href="/cart">
              View cart
            </Link>
          </div>
          {message && (
            <p role="status" className="success text-sm mt-4">
              {message}
            </p>
          )}
          <div className="panel mt-7 p-5 text-sm space-y-3 muted">
            <p>Free delivery from ₹499. ₹99 below.</p>
            <p>Estimated delivery in 3–7 business days.</p>
            <p>Returns within 30 days of recorded delivery.</p>
          </div>
        </div>
      </section>
      <section className="mt-16 grid gap-8 lg:grid-cols-[1.3fr_.7fr]">
        <div>
          <h2 className="text-2xl font-bold">Customer reviews</h2>
          {reviews.length ? (
            <div className="mt-5 space-y-4">
              {reviews.map((r) => (
                <article key={r._id} className="panel p-5">
                  <div className="flex flex-wrap justify-between gap-3">
                    <b>{r.customerName}</b>
                    <span
                      className="text-amber-300"
                      aria-label={`${r.rating} out of 5 stars`}
                    >
                      {"★".repeat(r.rating)}
                    </span>
                  </div>
                  <p className="mt-3 leading-7 text-slate-300">{r.comment}</p>
                  <p className="text-xs text-emerald-300 mt-3">
                    Verified purchase ·{" "}
                    {new Date(r.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="muted mt-4">
              Be the first verified buyer to leave a review.
            </p>
          )}
        </div>
        <div className="panel p-5 h-fit">
          <h2 className="text-xl font-bold">Share your experience</h2>
          {user ? (
            <form onSubmit={review}>
              <p className="muted text-sm my-4">
                We verify your purchase automatically.
              </p>
              <label className="field-label" htmlFor="review-rating">
                Rating
              </label>
              <select
                id="review-rating"
                className="field mb-4"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} stars
                  </option>
                ))}
              </select>
              <label className="field-label" htmlFor="review-comment">
                Your review
              </label>
              <textarea
                id="review-comment"
                className="field min-h-28"
                required
                minLength={3}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <button className="button-primary mt-4" disabled={busy}>
                {busy ? "Saving…" : "Submit review"}
              </button>
              {error && (
                <p role="alert" className="error mt-4 text-sm">
                  {error}
                </p>
              )}
            </form>
          ) : (
            <>
              <p className="muted my-4 text-sm">
                Sign in after purchasing this product to leave a review.
              </p>
              <Link className="button-secondary" href="/login">
                Sign in
              </Link>
            </>
          )}
        </div>
      </section>
    </>
  );
}
