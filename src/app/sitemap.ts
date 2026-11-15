import { MetadataRoute } from "next";
import { STORE_URL } from "@/lib/store";
import { Product } from "@/models/Product";
import { connectDB } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = [
    "",
    "/shop",
    "/faq",
    "/contact",
    "/privacy-policy",
    "/terms",
  ].map((path) => ({ url: `${STORE_URL}${path}` }));
  await connectDB();
  const products = await Product.find({ active: { $ne: false } })
    .select("_id updatedAt")
    .limit(45000)
    .lean();
  return [
    ...pages,
    ...products.map((p) => ({ url: `${STORE_URL}/products/${p._id}` })),
  ];
}
