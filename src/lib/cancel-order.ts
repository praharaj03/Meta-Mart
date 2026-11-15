import { Order } from "@/models/Order";
import { Coupon } from "@/models/Coupon";
import { ownerFilter } from "./auth";
import { canCancel } from "./order-policy";
import { checkoutBelongsToOrder } from "./payment-policy";
import { restoreStock } from "./checkout";
import { getStripe } from "./stripe";
import { confirmPayment, refundOrder } from "./payments";
import { queueOrderEmail } from "./outbox";
import { HttpError } from "./http";

export async function cancelOrder(
  orderId: string,
  reason: string,
  user: { id: string; email: string },
) {
  const order = await Order.findOne({ orderId, ...ownerFilter(user) });
  if (!order) throw new HttpError(404, "Order not found");
  const alreadyCancelled =
    order.status === "cancelled" || order.status === "refunded";
  if (!alreadyCancelled) {
    if (!canCancel(order.status))
      throw new HttpError(
        409,
        "Only orders awaiting dispatch can be cancelled",
      );
    if (
      order.status === "pending" &&
      !order.stripeSessionId &&
      order.inventoryReserved
    )
      throw new HttpError(
        409,
        "Checkout is being prepared. Please retry shortly.",
      );
    if (order.stripeSessionId) {
      const stripe = getStripe();
      let checkout = await stripe.checkout.sessions.retrieve(
        order.stripeSessionId,
      );
      // Check the selected order before expiring or confirming any session.
      if (!checkoutBelongsToOrder(order, checkout))
        throw new HttpError(409, "Payment does not match the order");
      if (checkout.status === "open") {
        try {
          checkout = await stripe.checkout.sessions.expire(checkout.id);
        } catch {
          checkout = await stripe.checkout.sessions.retrieve(checkout.id);
          if (checkout.status === "open")
            throw new HttpError(
              409,
              "Payment is in progress. Please retry shortly.",
            );
        }
      }
      if (checkout.status === "complete")
        await confirmPayment(checkout, {
          expectedOrderId: orderId,
          notifyPurchase: false,
        });
    }
    await Order.db.transaction(async (session) => {
      const current = await Order.findOne({
        orderId,
        ...ownerFilter(user),
      }).session(session);
      if (!current) throw new HttpError(404, "Order not found");
      if (current.status === "cancelled" || current.status === "refunded")
        return;
      if (!canCancel(current.status))
        throw new HttpError(
          409,
          "Order status changed. Refresh and try again.",
        );
      if (current.inventoryReserved) await restoreStock(current, session);
      if (
        current.couponReserved &&
        current.couponCode &&
        current.paymentStatus !== "paid"
      ) {
        await Coupon.updateOne(
          { code: current.couponCode, usedCount: { $gt: 0 } },
          { $inc: { usedCount: -1 } },
          { session },
        );
        current.couponReserved = false;
      }
      current.inventoryReserved = false;
      current.status = "cancelled";
      current.cancelReason = reason;
      current.history.push({
        status: "cancelled",
        at: new Date(),
        note: "Cancelled by customer",
      });
      await current.save({ session });
      await queueOrderEmail(orderId, "cancelled", session);
    });
  }
  try {
    await refundOrder(orderId);
    return { success: true, refundPending: false };
  } catch {
    // Cancellation is already durable. A provider failure must not make the UI
    // report that cancellation failed; the existing recovery job can retry.
    await Order.updateOne(
      { orderId, paymentStatus: "paid" },
      { $set: { refundStatus: "pending_retry" } },
    );
    return { success: true, refundPending: true };
  }
}
