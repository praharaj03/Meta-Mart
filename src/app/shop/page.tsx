import { Suspense } from "react";
import Shop from "@/components/Shop";
type Search = Promise<Record<string, string | string[] | undefined>>;
async function ProductPreload({ searchParams }: { searchParams: Search }) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(await searchParams)) {
    for (const item of Array.isArray(value)
      ? value
      : value === undefined
        ? []
        : [value]) {
      params.append(name, item);
    }
  }
  params.sort();
  return (
    <link
      rel="preload"
      as="fetch"
      href={`/api/products?${params}`}
      crossOrigin="anonymous"
    />
  );
}
export default function ShopPage({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <Suspense fallback={null}>
        <ProductPreload searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<div className="page-shell">Loading shop…</div>}>
        <Shop />
      </Suspense>
    </>
  );
}
