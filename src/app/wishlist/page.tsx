"use client";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { useWishlist } from "@/context/WishlistContext";
import { useHydrated } from "@/context/useBrowserStorage";
export default function WishlistPage() {
  const { items } = useWishlist();
  const hydrated = useHydrated();
  return (
    <>
      <Navbar />
      <main id="main-content" className="page-shell">
        <p className="eyebrow text-xs text-emerald-300">Your favourites</p>
        <h1 className="text-4xl font-bold mt-3 mb-4">Saved for later.</h1>
        <p className="muted mb-8">
          {items.length} saved item{items.length === 1 ? "" : "s"}. Prices and
          availability are checked at checkout.
        </p>
        {!hydrated ? (
          <p role="status">Restoring wishlist…</p>
        ) : items.length ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {items.map((item) => (
              <ProductCard
                key={item.id}
                product={{ ...item, _id: item.id, reviews: item.reviews || 0 }}
              />
            ))}
          </div>
        ) : (
          <div className="panel p-12 text-center">
            <h2 className="text-xl font-bold">Keep your favourites close.</h2>
            <p className="muted my-4">
              Tap the heart on any product to save it here.
            </p>
            <Link href="/shop" className="button-primary">
              Explore products
            </Link>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
