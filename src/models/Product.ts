import mongoose, { Schema, models, Model } from "mongoose";
export interface ProductRecord {
  name: string;
  price: number;
  originalPrice: number;
  image: string;
  images: string[];
  description: string;
  rating: number;
  reviews: number;
  category: string;
  badge: string;
  stock?: number | null;
  active?: boolean;
  createdAt: Date;
}
const schema = new Schema<ProductRecord>(
  {
    name: { type: String, required: true, maxlength: 200 },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, required: true, min: 0 },
    image: { type: String, required: true },
    images: { type: [String], default: [] },
    description: { type: String, default: "" },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviews: { type: Number, default: 0 },
    category: { type: String, required: true },
    badge: { type: String, default: "New" },
    // null preserves existing catalogues until an administrator sets actual stock counts.
    stock: {
      type: Number,
      min: 0,
      default: null,
      validate: {
        validator: (n: number | null) => n === null || Number.isInteger(n),
        message: "Stock must be an integer",
      },
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
schema.index({ category: 1, price: 1 });
schema.index({ name: "text", description: "text" });
export const Product =
  (models.Product as Model<ProductRecord>) ||
  mongoose.model<ProductRecord>("Product", schema);
