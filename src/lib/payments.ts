import Stripe from "stripe";
import { Order } from "@/models/Order";
import { getStripe } from "./stripe";
import { HttpError } from "./http";
import {
  paymentMatches,
  legacyTestPaymentMatches,
  paidOrderStatus,
} from "./payment-policy";
import { queueOrderEmail } from "./outbox";
export async function confirmPayment(
  checkout: Stripe.Checkout.Session,
  options: { expectedOrderId?: string; notifyPurchase?: boolean } = {},
) {
  if (
    checkout.payment_status !== "paid" &&
    checkout.payment_status !== "no_payment_required"
  )
    return;
  const orderId = checkout.metadata?.orderId;
  if (!orderId) throw new HttpError(400, "Missing order reference");
  if (options.expectedOrderId && options.expectedOrderId !== orderId)
    throw new HttpError(409, "Payment does not match the order");
  await Order.db.transaction(async (session) => {
    const order = await Order.findOne({ orderId }).session(session);
    if (!order)
      throw new HttpError(409, "Order is not ready. Retry this event.");
    const strict = paymentMatches(order, checkout);
    if (!strict && !legacyTestPaymentMatches(order, checkout))
      throw new HttpError(409, "Payment does not match the order");
    if (order.paymentStatus === "paid" || order.paymentStatus === "refunded")
      return;
    order.paymentStatus = "paid";
    order.paymentAmountMinor = checkout.amount_total!;
    order.paymentCurrency = checkout.currency!;
    order.paymentReconciliation = strict ? "strict" : "legacy_test";
    order.stripeSessionId = checkout.id;
    order.paymentIntentId =
      typeof checkout.payment_intent === "string"
        ? checkout.payment_intent
        : checkout.payment_intent?.id;
    if (order.status === "pending") {
      order.status = paidOrderStatus(order.status);
      order.history.push({
        status: "confirmed",
        at: new Date(),
        note: "Payment verified",
      });
    }
    await order.save({ session });
    if (options.notifyPurchase !== false)
      await queueOrderEmail(orderId, "purchase", session);
  });
  const order = await Order.findOne({ orderId });
  if (order?.status === "cancelled" && order.paymentStatus === "paid")
    await refundOrder(orderId);
}
export async function refundOrder(orderId: string) {
  const order = await Order.findOne({ orderId }).orFail();
  if (order.paymentStatus === "refunded") return;
  if (order.paymentStatus !== "paid") return;
  if (!["cancelled", "returned"].includes(order.status))
    throw new HttpError(409, "Order is not eligible for a refund");
  if (!order.paymentIntentId) {
    if ((order.paymentAmountMinor ?? Math.round(order.total * 100)) === 0) {
      await Order.updateOne(
        { orderId },
        {
          $set: {
            paymentStatus: "refunded",
            refundStatus: "succeeded",
            status: "refunded",
          },
        },
      );
      return;
    }
    if (!order.stripeSessionId)
      throw new HttpError(409, "Payment needs support review before refund");
    const checkout = await getStripe().checkout.sessions.retrieve(
      order.stripeSessionId,
    );
    order.paymentIntentId =
      typeof checkout.payment_intent === "string"
        ? checkout.payment_intent
        : checkout.payment_intent?.id;
    if (!order.paymentIntentId)
      throw new HttpError(409, "Payment needs support review before refund");
    await order.save();
  }
  const refund = await getStripe().refunds.create(
    {
      payment_intent: order.paymentIntentId,
      metadata: { orderId: order.orderId },
    },
    { idempotencyKey: `refund:${order.orderId}` },
  );
  await recordRefund(refund);
}

export async function recordRefund(refund: Stripe.Refund) {
  const paymentIntentId =
    typeof refund.payment_intent === "string"
      ? refund.payment_intent
      : refund.payment_intent?.id;
  if (!paymentIntentId) return;
  const order = await Order.findOne({ paymentIntentId });
  if (!order) return;
  let complete =
    refund.status === "succeeded" &&
    refund.amount ===
      (order.paymentAmountMinor ?? Math.round(order.total * 100));
  if (refund.status === "succeeded" && !complete && refund.charge) {
    const chargeId =
      typeof refund.charge === "string" ? refund.charge : refund.charge.id;
    const charge = await getStripe().charges.retrieve(chargeId);
    complete =
      charge.currency === (order.paymentCurrency || order.currency || "inr") &&
      charge.amount_refunded >=
        (order.paymentAmountMinor ?? Math.round(order.total * 100));
  }
  await Order.updateOne(
    { orderId: order.orderId, paymentStatus: "paid" },
    {
      $set: {
        refundId: refund.id,
        refundStatus:
          refund.status === "succeeded" && !complete
            ? "partial"
            : refund.status || "pending",
        ...(complete ? { paymentStatus: "refunded", status: "refunded" } : {}),
      },
      ...(complete
        ? {
            $push: {
              history: {
                status: "refunded",
                at: new Date(),
                note: "Refund confirmed by Stripe",
              },
            },
          }
        : {}),
    },
  );
}
