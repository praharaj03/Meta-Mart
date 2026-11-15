import { toPaise } from "./currency";
import { SHIPPING_FREE_THRESHOLD, STANDARD_SHIPPING } from "./store";
import type { CartItem, Quote } from "../types/store";
export function calculateTotals(
  items: { price: number; quantity: number }[],
  discountRupees = 0,
) {
  const subtotalPaise = items.reduce(
    (sum, item) => sum + toPaise(item.price) * item.quantity,
    0,
  );
  if (!Number.isSafeInteger(subtotalPaise) || subtotalPaise > 100_000_000)
    throw new Error("Order total is too large");
  const shippingPaise =
    subtotalPaise >= toPaise(SHIPPING_FREE_THRESHOLD)
      ? 0
      : toPaise(STANDARD_SHIPPING);
  const discountPaise = Math.min(toPaise(discountRupees), subtotalPaise);
  return {
    subtotal: subtotalPaise / 100,
    shipping: shippingPaise / 100,
    tax: 0,
    discount: discountPaise / 100,
    total: (subtotalPaise + shippingPaise - discountPaise) / 100,
  };
}

// Display estimates use verified unit prices; checkout still validates on the server.
export function previewCartQuote(
  items: CartItem[],
  couponCode: string,
  verified?: Quote,
): Quote {
  const pricedItems = items.map((item) => ({
    ...item,
    price:
      verified?.items.find((known) => known.id === item.id)?.price ??
      item.price,
  }));
  const { subtotal } = calculateTotals(pricedItems);
  const coupon = verified?.couponCode === couponCode ? verified.coupon : null;
  const discount =
    coupon && subtotal >= coupon.minOrder
      ? coupon.discountType === "percent"
        ? (subtotal * coupon.discountValue) / 100
        : coupon.discountValue
      : 0;
  return {
    items: pricedItems,
    ...calculateTotals(pricedItems, discount),
    couponCode,
    coupon,
  };
}
