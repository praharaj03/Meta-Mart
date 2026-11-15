import { NextRequest, NextResponse, after } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { connectDB } from "@/lib/db";
import { canTransition } from "@/lib/order-policy";
import { fail, readBody, sameOrigin, textField, HttpError } from "@/lib/http";
import { queueOrderEmail, processEmails } from "@/lib/outbox";
import { refundOrder } from "@/lib/payments";
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    sameOrigin(req);
    await requireAdmin();
    await connectDB();
    const { id } = await params;
    const body = await readBody(req);
    const status = textField(body.status, "status", 40);
    let trackingUrl: string | undefined;
    if (body.trackingUrl) {
      const url = new URL(textField(body.trackingUrl, "tracking URL", 500));
      if (url.protocol !== "https:")
        throw new HttpError(400, "Tracking URL must use HTTPS");
      trackingUrl = url.href;
    }
    if (status === "refunded") {
      const order = await Order.findOne({ orderId: id });
      if (
        !order ||
        !["returned", "cancelled", "refunded"].includes(order.status)
      )
        throw new HttpError(
          409,
          "Receive and check the return before refunding",
        );
      await refundOrder(id);
    } else {
      await Order.db.transaction(async (session) => {
        const order = await Order.findOne({ orderId: id }).session(session);
        if (!order) throw new HttpError(404, "Order not found");
        if (order.status === status) return;
        if (
          order.paymentStatus !== "paid" ||
          !canTransition(order.status, status)
        )
          throw new HttpError(409, "Invalid order transition");
        if (status === "replacement_shipped") {
          if (order.returnType !== "replacement")
            throw new HttpError(409, "This return requests a refund");
          for (const item of order.items) {
            if (!item.trackedStock) continue;
            const result = await Product.updateOne(
              { _id: item.id, stock: { $gte: item.quantity } },
              { $inc: { stock: -item.quantity } },
              { session },
            );
            if (!result.modifiedCount)
              throw new HttpError(409, "Replacement is out of stock");
          }
        }
        order.status = status;
        if (trackingUrl) order.trackingUrl = trackingUrl;
        if (status === "shipped") order.shippedAt = new Date();
        if (status === "delivered") {
          order.deliveredAt = new Date();
          await queueOrderEmail(id, "delivery", session);
        }
        order.history.push({
          status,
          at: new Date(),
          note: "Updated by fulfilment team",
        });
        await order.save({ session });
      });
    }
    after(() =>
      processEmails(5)
        .then(() => undefined)
        .catch(() => undefined),
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    return fail(error);
  }
}
