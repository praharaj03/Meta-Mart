"use client";
import { FormEvent, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ProductCard from "./ProductCard";
import { ProductView } from "@/types/store";
import { fetchJSON } from "@/lib/client";
import { createQueryCache } from "@/lib/query-cache";
interface Results {
  products: ProductView[];
  total: number;
  page: number;
  hasMore: boolean;
  categories: string[];
}
const catalogue = createQueryCache((key: string) =>
  fetchJSON<Results>(`/api/products?${key}`),
);
function navigate(query: string) {
  window.history.pushState(null, "", query ? `/shop?${query}` : "/shop");
}
export default function Shop() {
  const params = useSearchParams();
  const query = new URLSearchParams(params.toString());
  query.sort();
  const key = query.toString();
  const [result, setResult] = useState<{
    key: string;
    data?: Results;
    error?: string;
  }>({ key: "" });
  const [filters, setFilters] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    catalogue
      .load(key)
      .then((data) => {
        if (active) setResult({ key, data });
      })
      .catch((error) => {
        if (active) setResult({ key, error: error.message });
      });
    return () => {
      active = false;
    };
  }, [key, retry]);
  const data =
    catalogue.peek(key) || (result.key === key ? result.data : undefined);
  const error = result.key === key ? result.error : undefined;
  function update(name: string, value: string) {
    const next = new URLSearchParams(key);
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("page");
    navigate(next.toString());
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    const next = new URLSearchParams(key);
    ["q", "min", "max", "rating"].forEach((name) => {
      const v = String(values.get(name) || "");
      if (v) next.set(name, v);
      else next.delete(name);
    });
    next.delete("page");
    navigate(next.toString());
  }
  return (
    <>
      <Navbar />
      <main id="main-content" className="page-shell">
        <p className="eyebrow text-xs text-emerald-300">The collection</p>
        <div className="mt-3 mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="display-font text-3xl sm:text-5xl font-bold">
              Find your next everyday favourite.
            </h1>
            <p className="muted mt-3">
              Considered essentials. Clear prices. All in rupees.
            </p>
          </div>
        </div>
        <form key={key} onSubmit={submit} className="panel p-4 sm:p-5 mb-7">
          <div className="flex flex-wrap gap-3">
            <div className="flex-1 basis-60">
              <label htmlFor="shop-search" className="sr-only">
                Search products
              </label>
              <input
                id="shop-search"
                name="q"
                defaultValue={params.get("q") || ""}
                maxLength={100}
                className="field"
                placeholder="Search products…"
              />
            </div>
            <button className="button-primary" type="submit">
              Search
            </button>
            <button
              type="button"
              className="button-secondary"
              aria-expanded={filters}
              aria-controls="shop-filters"
              onClick={() => setFilters((v) => !v)}
            >
              Filters {filters ? "−" : "+"}
            </button>
            <label className="sr-only" htmlFor="shop-sort">
              Sort products
            </label>
            <select
              id="shop-sort"
              className="field w-auto flex-1 sm:flex-none"
              value={params.get("sort") || "newest"}
              onChange={(e) => update("sort", e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating">Top rated</option>
            </select>
          </div>
          {filters && (
            <div
              id="shop-filters"
              className="grid sm:grid-cols-4 gap-4 mt-5 border-t border-[#293441] pt-5"
            >
              <label className="text-sm">
                Min price (₹)
                <input
                  name="min"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={params.get("min") || ""}
                  className="field mt-2"
                />
              </label>
              <label className="text-sm">
                Max price (₹)
                <input
                  name="max"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={params.get("max") || ""}
                  className="field mt-2"
                />
              </label>
              <label className="text-sm">
                Minimum rating
                <select
                  name="rating"
                  defaultValue={params.get("rating") || ""}
                  className="field mt-2"
                >
                  <option value="">Any rating</option>
                  <option value="4">4+ stars</option>
                  <option value="3">3+ stars</option>
                </select>
              </label>
              <button className="button-primary self-end">Apply filters</button>
            </div>
          )}
        </form>
        <div
          className="flex flex-wrap gap-2 mb-6"
          aria-label="Product categories"
        >
          {["All", ...(data?.categories || [])].map((category) => (
            <button
              key={category}
              className={`px-4 py-2 min-h-11 rounded-full border text-sm ${(params.get("category") || "All") === category ? "border-emerald-300 bg-emerald-300/10 text-emerald-200" : "border-[#293441] text-slate-300"}`}
              aria-pressed={(params.get("category") || "All") === category}
              onClick={() =>
                update("category", category === "All" ? "" : category)
              }
            >
              {category}
            </button>
          ))}
        </div>
        {error ? (
          <div className="panel p-8 text-center">
            <p role="alert" className="error">
              {error}
            </p>
            <button
              className="button-secondary mt-4"
              onClick={() => setRetry((v) => v + 1)}
            >
              Retry
            </button>
          </div>
        ) : !data ? (
          <div
            role="status"
            aria-label="Loading products"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
          >
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="skeleton h-96" />
            ))}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap justify-between gap-3 mb-5 text-sm muted">
              <p role="status">
                {data.total} product{data.total === 1 ? "" : "s"} found
              </p>
              {key && (
                <button
                  className="text-emerald-300"
                  onClick={() => navigate("")}
                >
                  Clear search & filters
                </button>
              )}
            </div>
            {data.products.length ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {data.products.map((product, index) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    eager={index < 4}
                  />
                ))}
              </div>
            ) : (
              <div className="panel p-12 text-center">
                <h2 className="text-xl font-bold">No products found</h2>
                <p className="muted mt-2">
                  Try another search or clear your filters.
                </p>
              </div>
            )}
            <nav
              aria-label="Product pages"
              className="mt-9 flex items-center justify-center gap-4"
            >
              <button
                className="button-secondary"
                disabled={data.page <= 1}
                onClick={() => {
                  const p = new URLSearchParams(key);
                  p.set("page", String(data.page - 1));
                  navigate(p.toString());
                }}
              >
                Previous
              </button>
              <span className="text-sm muted">Page {data.page}</span>
              <button
                className="button-secondary"
                disabled={!data.hasMore}
                onClick={() => {
                  const p = new URLSearchParams(key);
                  p.set("page", String(data.page + 1));
                  navigate(p.toString());
                }}
              >
                Next
              </button>
            </nav>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
