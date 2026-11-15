import { toPaise } from "./currency";
import { SHIPPING_FREE_THRESHOLD, STANDARD_SHIPPING } from "./store";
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
