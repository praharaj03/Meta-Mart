import mongoose, { Schema, models, Model } from "mongoose";
export interface OrderItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  trackedStock?: boolean;
}
export interface OrderRecord {
  orderId: string;
  userId?: string;
  userEmail: string;
  userName: string;
  items: OrderItem[];
  total: number;
  subtotal?: number;
  shipping?: number;
  tax?: number;
  currency: string;
  couponCode?: string;
  couponDiscount: number;
  couponReserved?: boolean;
  address: string;
  shippingAddress?: {
    name: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
  };
  status: string;
  paymentStatus: string;
  paymentAmountMinor?: number;
  paymentCurrency?: string;
  paymentReconciliation?: string;
  stripeSessionId?: string;
  paymentIntentId?: string;
  checkoutKey?: string;
  reservationExpiresAt?: Date;
  inventoryReserved?: boolean;
  cancelReason?: string;
  returnReason?: string;
  returnType?: string;
  returnRequestedAt?: Date;
  deliveredAt?: Date;
  shippedAt?: Date;
  trackingUrl?: string;
  refundId?: string;
  refundStatus?: string;
  history: { status: string; at: Date; note?: string }[];
  purchaseEmailSentAt?: Date;
  deliveryEmailSentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
const itemSchema = new Schema(
  {
    id: String,
    name: String,
    price: Number,
    image: String,
    quantity: { type: Number, min: 1, max: 99 },
    trackedStock: Boolean,
  },
  { _id: false },
);
const schema = new Schema<OrderRecord>(
  {
    orderId: { type: String, required: true, unique: true },
    userId: { type: String, index: true },
    userEmail: { type: String, required: true, lowercase: true },
    userName: String,
    items: [itemSchema],
    total: { type: Number, required: true, min: 0 },
    subtotal: Number,
    shipping: Number,
    tax: Number,
    currency: { type: String, default: "inr", enum: ["inr"] },
    couponCode: String,
    couponDiscount: { type: Number, default: 0 },
    couponReserved: Boolean,
    address: String,
    shippingAddress: {
      name: String,
      phone: String,
      address: String,
      city: String,
      state: String,
      pincode: String,
    },
    status: {
      type: String,
      default: "pending",
      enum: [
        "pending",
        "confirmed",
        "shipped",
        "out_for_delivery",
        "delivered",
        "cancelled",
        "return_requested",
        "replacement_requested",
        "pickup_scheduled",
        "returned",
        "replacement_shipped",
        "refunded",
      ],
    },
    paymentStatus: {
      type: String,
      default: "unpaid",
      enum: ["unpaid", "paid", "refunded", "failed"],
    },
    paymentAmountMinor: { type: Number, min: 0 },
    paymentCurrency: String,
    paymentReconciliation: { type: String, enum: ["strict", "legacy_test"] },
    stripeSessionId: String,
    paymentIntentId: String,
    checkoutKey: String,
    reservationExpiresAt: Date,
    inventoryReserved: Boolean,
    cancelReason: String,
    returnReason: String,
    returnType: { type: String, enum: ["refund", "replacement"] },
    returnRequestedAt: Date,
    deliveredAt: Date,
    shippedAt: Date,
    trackingUrl: String,
    refundId: String,
    refundStatus: String,
    history: [{ status: String, at: Date, note: String }],
    purchaseEmailSentAt: Date,
    deliveryEmailSentAt: Date,
  },
  { timestamps: true },
);
schema.index({ userId: 1, createdAt: -1 });
schema.index({ userEmail: 1, createdAt: -1 });
schema.index({ checkoutKey: 1 }, { unique: true, sparse: true });
schema.index({ stripeSessionId: 1 }, { unique: true, sparse: true });
// Next.js hot reload can retain the pre-reconciliation Mongoose model. Rebuild
// that development-only cache so new payment fields are actually persisted.
if (
  process.env.NODE_ENV === "development" &&
  models.Order &&
  !models.Order.schema.path("paymentAmountMinor")
) {
  mongoose.deleteModel("Order");
}
export const Order =
  (models.Order as Model<OrderRecord>) ||
  mongoose.model<OrderRecord>("Order", schema);
