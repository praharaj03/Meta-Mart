type PaymentOrder = {
  orderId: string;
  total: number;
  userId?: string;
  stripeSessionId?: string;
  checkoutKey?: string;
};
type CheckoutPayment = {
  amount_total: number | null;
  currency: string | null;
  metadata: Record<string, string> | null;
  id: string;
  livemode?: boolean;
  status?: string | null;
  payment_status?: string;
};

export function checkoutBelongsToOrder(
  order: PaymentOrder,
  checkout: CheckoutPayment,
) {
  return (
    checkout.metadata?.orderId === order.orderId &&
    (!order.stripeSessionId || order.stripeSessionId === checkout.id) &&
    (checkout.metadata?.userId || undefined) === (order.userId || undefined)
  );
}

export function paymentMatches(order: PaymentOrder, checkout: CheckoutPayment) {
  return (
    checkoutBelongsToOrder(order, checkout) &&
    checkout.currency === "inr" &&
    checkout.amount_total === Math.round(order.total * 100)
  );
}

// Pre-migration demo checkouts used timestamp IDs, no Clerk metadata, USD,
// and a displayed total that could include tax absent from the actual charge.
// Only their existing, directly linked Stripe TEST session may be reconciled.
export function legacyTestPaymentMatches(
  order: PaymentOrder,
  checkout: CheckoutPayment,
) {
  return (
    /^ORD\d{13}$/.test(order.orderId) &&
    !order.userId &&
    !order.checkoutKey &&
    !checkout.metadata?.userId &&
    !!order.stripeSessionId &&
    checkoutBelongsToOrder(order, checkout) &&
    checkout.livemode === false &&
    checkout.status === "complete" &&
    ["paid", "no_payment_required"].includes(checkout.payment_status || "") &&
    ["usd", "inr"].includes(checkout.currency || "") &&
    Number.isSafeInteger(checkout.amount_total) &&
    checkout.amount_total! >= 0
  );
}
export function paidOrderStatus(current: string) {
  return current === "pending" ? "confirmed" : current;
}
