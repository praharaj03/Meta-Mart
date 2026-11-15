import { ClientSession } from "mongoose";
import { Product } from "@/models/Product";
import { Order, OrderRecord } from "@/models/Order";
import { Coupon } from "@/models/Coupon";
import { BlockedUser } from "@/models/BlockedUser";
import { connectDB } from "./db";
import { HttpError } from "./http";
import { calculateTotals } from "./pricing";
import { validateCoupon } from "./coupon";
export { parseItems, parseAddress } from "./validation";
import { parseItems } from "./validation";
import { recoverCartItems, savedCartIdentities } from "./cart-recovery";
export async function quoteCart(
  input: unknown,
  couponCode?: unknown,
  session?: ClientSession,
  recoverSavedItems = false,
) {
  await connectDB();
  let requested = parseItems(input);
  const query = Product.find({
    _id: { $in: requested.map((item) => item.id) },
  });
  if (session) query.session(session);
  const products = await query.lean();
  if (recoverSavedItems) {
    const missing = savedCartIdentities(input).filter(
      (item) => !products.some((product) => product._id.toString() === item.id),
    );
    if (missing.length) {
      const candidates = await Product.find({
        active: { $ne: false },
        $or: missing.map(({ name, image }) => ({ name, image })),
      }).lean();
      const known = new Set(products.map((product) => product._id.toString()));
      products.push(
        ...candidates.filter((product) => !known.has(product._id.toString())),
      );
      // Re-parse to merge aliases and enforce quantity limits on canonical IDs.
      requested = parseItems(recoverCartItems(requested, input, products));
    }
  }
  const items = requested.map((item) => {
    const product = products.find((p) => p._id.toString() === item.id);
    if (!product || product.active === false)
      throw new HttpError(
        409,
        "A product is no longer available. Please update your cart.",
      );
    if (product.stock != null && product.stock < item.quantity)
      throw new HttpError(409, `Not enough stock for ${product.name}`);
    return {
      id: item.id,
      quantity: item.quantity,
      name: product.name,
      image: product.image,
      price: product.price,
      trackedStock: product.stock != null,
    };
  });
  const base = calculateTotals(items);
  const coupon =
    typeof couponCode === "string" && couponCode.trim()
      ? await validateCoupon(couponCode, base.subtotal, session)
      : null;
  return {
    items,
    ...calculateTotals(items, coupon?.discount || 0),
    couponCode: coupon?.code || "",
    coupon: coupon
      ? {
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          minOrder: coupon.minOrder,
        }
      : null,
  };
}
export async function assertNotBlocked(email: string) {
  await connectDB();
  if (await BlockedUser.exists({ email }))
    throw new HttpError(
      403,
      "Your account is restricted. Please contact support.",
    );
}
export async function releaseReservation(
  orderId: string,
  nextStatus = "cancelled",
) {
  await connectDB();
  await Order.db.transaction(async (session) => {
    const order = await Order.findOne({
      orderId,
      inventoryReserved: true,
      paymentStatus: { $ne: "paid" },
    }).session(session);
    if (!order) return;
    await restoreStock(order, session);
    if (order.couponReserved && order.couponCode)
      await Coupon.updateOne(
        { code: order.couponCode, usedCount: { $gt: 0 } },
        { $inc: { usedCount: -1 } },
        { session },
      );
    order.inventoryReserved = false;
    order.couponReserved = false;
    order.status = nextStatus;
    order.history.push({
      status: nextStatus,
      at: new Date(),
      note: "Checkout reservation released",
    });
    await order.save({ session });
  });
}
export async function restoreStock(
  order: Pick<OrderRecord, "items">,
  session: ClientSession,
) {
  for (const item of order.items) {
    if (item.trackedStock)
      await Product.updateOne(
        { _id: item.id, stock: { $ne: null } },
        { $inc: { stock: item.quantity } },
        { session },
      );
  }
}
