import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductDetails from "@/components/ProductDetails";
import { getProduct } from "@/lib/catalog";
import { STORE_URL } from "@/lib/store";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const data = await getProduct((await params).id);
  if (!data) return { title: "Product not found", robots: { index: false } };
  return {
    title: data.product.name,
    description: data.product.description?.slice(0, 160),
    alternates: { canonical: `/products/${data.product._id}` },
    openGraph: { title: data.product.name, images: [data.product.image] },
  };
}
export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const data = await getProduct((await params).id);
  if (!data) notFound();
  const p = data.product;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    image: p.images,
    description: p.description,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: p.price,
      url: `${STORE_URL}/products/${p._id}`,
      ...(p.stock != null
        ? {
            availability:
              p.stock > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
          }
        : {}),
    },
  };
  return (
    <>
      <Navbar />
      <main id="main-content" className="page-shell">
        <Link href="/shop" className="text-sm text-emerald-300">
          ← Back to collection
        </Link>
        <ProductDetails {...data} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
          }}
        />
      </main>
      <Footer />
    </>
  );
}
