import { cache } from "react";
import { unstable_cache } from "next/cache";
import { Product } from "@/models/Product";
import { Review } from "@/models/Review";
import { connectDB } from "./db";
const getCategories = unstable_cache(
  async () => {
    await connectDB();
    const categories: string[] = await Product.distinct("category", {
      active: { $ne: false },
    });
    return categories.sort();
  },
  ["catalogue-categories-v1"],
  { revalidate: 60 },
);
export async function listProducts(params: {
  q?: string;
  category?: string;
  sort?: string;
  page?: number;
  limit?: number;
  min?: number;
  max?: number;
  rating?: number;
}) {
  await connectDB();
  const filter: Record<string, unknown> = { active: { $ne: false } };
  if (params.q)
    filter.name = {
      $regex: params.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  if (params.category && params.category !== "All")
    filter.category = params.category;
  if (params.min !== undefined || params.max !== undefined)
    filter.price = {
      ...(params.min !== undefined ? { $gte: params.min } : {}),
      ...(params.max !== undefined ? { $lte: params.max } : {}),
    };
  if (params.rating) filter.rating = { $gte: params.rating };
  const page = params.page || 1,
    limit = params.limit || 12;
  const sort: Record<string, 1 | -1> =
    params.sort === "price-asc"
      ? { price: 1, _id: 1 }
      : params.sort === "price-desc"
        ? { price: -1, _id: 1 }
        : params.sort === "rating"
          ? { rating: -1, _id: 1 }
          : { createdAt: -1, _id: -1 };
  const [products, total, categories] = await Promise.all([
    Product.find(filter)
      .select(
        "name price originalPrice image category badge rating reviews stock",
      )
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
    getCategories(),
  ]);
  return {
    products: JSON.parse(JSON.stringify(products)),
    total,
    categories,
    page,
    hasMore: page * limit < total,
  };
}
export const getProduct = cache(async (id: string) => {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  await connectDB();
  const product = await Product.findOne({
    _id: id,
    active: { $ne: false },
  }).lean();
  if (!product) return null;
  const reviews = await Review.find({ productId: id })
    .select("customerName rating comment createdAt")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return JSON.parse(
    JSON.stringify({
      product: {
        ...product,
        images: product.images?.length ? product.images : [product.image],
      },
      reviews,
    }),
  );
});
