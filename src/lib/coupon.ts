import { ClientSession } from "mongoose";
import { connectDB } from "./db";
import { Coupon } from "@/models/Coupon";
import { HttpError } from "./http";
export async function validateCoupon(
  code: string,
  subtotal: number,
  session?: ClientSession,
) {
  await connectDB();
  if (!Number.isFinite(subtotal) || subtotal < 0)
    throw new HttpError(400, "Invalid subtotal");
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{1,40}$/.test(normalized))
    throw new HttpError(400, "Invalid coupon code");
  const query = Coupon.findOne({ code: normalized });
  if (session) query.session(session);
  const coupon = await query;
  if (!coupon || coupon.active === false)
    throw new HttpError(400, "Coupon is unavailable");
  if (coupon.expiresAt && coupon.expiresAt.getTime() <= Date.now())
    throw new HttpError(400, "Coupon has expired");
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses)
    throw new HttpError(400, "Coupon usage limit reached");
  if (subtotal < coupon.minOrder)
    throw new HttpError(
      400,
      `Minimum merchandise subtotal is ₹${coupon.minOrder}`,
    );
  if (
    !Number.isFinite(coupon.discountValue) ||
    coupon.discountValue < 0 ||
    (coupon.discountType === "percent" && coupon.discountValue > 100)
  )
    throw new HttpError(400, "Coupon is unavailable");
  const discount = Math.min(
    subtotal,
    coupon.discountType === "percent"
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue,
  );
  return {
    valid: true,
    code: normalized,
    discount: Math.round(discount * 100) / 100,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    minOrder: coupon.minOrder,
  };
}
