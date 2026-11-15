"use client";
import Link from "next/link";
import { FiHeart, FiShoppingBag, FiStar } from "react-icons/fi";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { ProductView } from "@/types/store";
import { formatINR } from "@/lib/currency";
import ProductImage from "./ProductImage";
import { useState } from "react";
export default function ProductCard({
  product,
  eager = false,
}: {
  product: ProductView;
  eager?: boolean;
}) {
  const { addToCart } = useCart();
  const wishlist = useWishlist();
  const [added, setAdded] = useState(false);
  const saved = wishlist.has(product._id);
  const discount =
    product.originalPrice > product.price && product.originalPrice > 0
      ? Math.round((1 - product.price / product.originalPrice) * 100)
      : 0;
  return (
    <article className="product-card group">
      <div className="relative overflow-hidden rounded-t-2xl bg-[#19232e]">
        <Link
          href={`/products/${product._id}`}
          aria-label={`View ${product.name}`}
        >
          <ProductImage
            src={product.image}
            alt={product.name}
            eager={eager}
            sizes="(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) calc((100vw - 68px) / 2), (max-width: 1279px) calc((100vw - 88px) / 3), 293px"
            className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>
        {product.badge && (
          <span className="absolute top-3 left-3 badge">{product.badge}</span>
        )}
        <button
          className="icon-button absolute top-3 right-3 bg-[#090d12]/90"
          aria-label={`${saved ? "Remove" : "Save"} ${product.name}`}
          aria-pressed={saved}
          onClick={() => wishlist.toggle({ ...product, id: product._id })}
        >
          <FiHeart className={saved ? "text-emerald-300 fill-current" : ""} />
        </button>
      </div>
      <div className="p-4 sm:p-5 flex flex-col flex-1">
        <p className="eyebrow text-[10px] text-emerald-300">
          {product.category}
        </p>
        <Link
          href={`/products/${product._id}`}
          className="font-semibold leading-6 mt-2 mb-3 hover:text-emerald-300"
        >
          {product.name}
        </Link>
        <p className="flex items-center gap-2 text-sm text-slate-400">
          <FiStar className="text-amber-300" />
          {product.reviews > 0
            ? `${product.rating.toFixed(1)} · ${product.reviews} reviews`
            : "No reviews yet"}
        </p>
        <div className="flex flex-wrap items-baseline gap-2 mt-4 mb-5">
          <b className="text-xl">{formatINR(product.price)}</b>
          {discount > 0 && (
            <>
              <s className="text-sm text-slate-400">
                {formatINR(product.originalPrice)}
              </s>
              <span className="text-xs text-emerald-300">{discount}% off</span>
            </>
          )}
        </div>
        <button
          disabled={product.stock === 0}
          className="button-primary w-full mt-auto"
          onClick={() => {
            addToCart({
              id: product._id,
              name: product.name,
              price: product.price,
              image: product.image,
            });
            setAdded(true);
          }}
        >
          <FiShoppingBag />
          {product.stock === 0
            ? "Out of stock"
            : added
              ? "Add another"
              : "Add to cart"}
        </button>
        <span role="status" className="sr-only">
          {added ? `${product.name} added to cart` : ""}
        </span>
      </div>
    </article>
  );
}
