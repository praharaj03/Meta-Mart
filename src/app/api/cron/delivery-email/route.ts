import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { Order } from "@/models/Order";
import { connectDB } from "@/lib/db";
import { releaseReservation } from "@/lib/checkout";
import { processEmails, queueOrderEmail } from "@/lib/outbox";
import { refundOrder } from "@/lib/payments";
import { getStripe } from "@/lib/stripe";
import { confirmPayment } from "@/lib/payments";
import { fail, HttpError } from "@/lib/http";
export const maxDuration = 60;
export async function GET(req: NextRequest) {
  try {
    const expected = `Bearer ${process.env.CRON_SECRET || ""}`;
    const supplied = req.headers.get("authorization") || "";
    if (
      !process.env.CRON_SECRET ||
      supplied.length !== expected.length ||
      !timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))
    )
      throw new HttpError(401, "Unauthorized");
    await connectDB();
    const stale = await Order.find({
      status: "pending",
      inventoryReserved: true,
      reservationExpiresAt: { $lt: new Date(Date.now() - 10 * 60_000) },
    }).limit(20);
    for (const order of stale) {
      if (order.stripeSessionId) {
        const checkout = await getStripe().checkout.sessions.retrieve(
          order.stripeSessionId,
        );
        if (checkout.status === "complete") {
          await confirmPayment(checkout);
          continue;
        }
        if (checkout.status === "open") continue;
      } else {
        // Recover a Stripe session created before an interrupted database write.
        const sessions = await getStripe().checkout.sessions.list({
          created: { gte: Math.floor(order.createdAt.getTime() / 1000) - 60 },
          limit: 100,
        });
        const checkout = sessions.data.find(
          (item) => item.metadata?.orderId === order.orderId,
        );
        if (checkout) {
          await Order.updateOne(
            { orderId: order.orderId },
            { $set: { stripeSessionId: checkout.id } },
          );
          if (checkout.status === "complete") {
            await confirmPayment(checkout);
            continue;
          }
          if (checkout.status === "open") continue;
        } else if (sessions.has_more) continue;
      }
      await releaseReservation(order.orderId);
    }
    const refunds = await Order.find({
      status: { $in: ["cancelled", "returned"] },
      paymentStatus: "paid",
      returnType: { $ne: "replacement" },
      refundStatus: { $nin: ["pending", "succeeded"] },
    }).limit(10);
    for (const order of refunds) await refundOrder(order.orderId);
    // Delivery notices require an actual recorded delivery, never an age estimate.
    const delivered = await Order.find({
      status: "delivered",
      deliveredAt: { $exists: true },
      deliveryEmailSentAt: { $exists: false },
    }).limit(20);
    for (const order of delivered) {
      await Order.db.transaction(async (session) => {
        await queueOrderEmail(order.orderId, "delivery", session);
        await Order.updateOne(
          { orderId: order.orderId },
          { $set: { deliveryEmailSentAt: new Date() } },
          { session },
        );
      });
    }
    return NextResponse.json({ sent: await processEmails(20) });
  } catch (error) {
    return fail(error);
  }
}
