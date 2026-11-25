import { NextRequest, NextResponse, after } from "next/server";
import { requireUser, ownerFilter } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/Order";
import { canReturn } from "@/lib/order-policy";
import { fail, readBody, sameOrigin, textField, HttpError } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { cancelOrder } from "@/lib/cancel-order";
import { queueOrderEmail, processEmails } from "@/lib/outbox";
export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    await connectDB();
    const orderId = req.nextUrl.searchParams.get("orderId");
    const filter = { ...ownerFilter(user), ...(orderId ? { orderId } : {}) };
    const orders = await Order.find(filter)
      .select("-checkoutKey -stripeSessionId -paymentIntentId -refundId")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    if (orderId && !orders.length) throw new HttpError(404, "Order not found");
    return NextResponse.json(orderId ? orders[0] : orders, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return fail(error);
  }
}
export async function POST() {
  return NextResponse.json(
    { error: "Use secure checkout to create an order" },
    { status: 405, headers: { Allow: "GET, PATCH" } },
  );
}
export async function PATCH(req: NextRequest) {
  try {
    sameOrigin(req);
    const user = await requireUser();
    await rateLimit(req, "order-update", 15, user.id);
    const body = await readBody(req);
    const orderId = textField(body.orderId, "order reference", 100);
    await connectDB();
    let result: { success: boolean; refundPending?: boolean } = {
      success: true,
    };
    if (body.cancelReason) {
      const reason = textField(body.cancelReason, "cancellation reason", 1000);
      result = await cancelOrder(orderId, reason, user);
    } else {
      const order = await Order.findOne({ orderId, ...ownerFilter(user) });
      if (!order) throw new HttpError(404, "Order not found");
      const reason = textField(body.returnReason, "return reason", 1000);
      if (body.returnType !== "refund" && body.returnType !== "replacement")
        throw new HttpError(400, "Select refund or replacement");
      if (!canReturn(order.status, order.deliveredAt))
        throw new HttpError(
          409,
          "Returns are available within 30 days of recorded delivery",
        );
      const status =
        body.returnType === "replacement"
          ? "replacement_requested"
          : "return_requested";
      const deliveredAt = order.deliveredAt;
      await Order.db.transaction(async (session) => {
        const updated = await Order.findOneAndUpdate(
          { orderId, ...ownerFilter(user), status: "delivered", deliveredAt },
          {
            $set: {
              status,
              returnReason: reason,
              returnType: body.returnType,
              returnRequestedAt: new Date(),
            },
            $push: { history: { status, at: new Date() } },
          },
          { returnDocument: "after", session },
        );
        if (!updated)
          throw new HttpError(409, "A return has already been requested");
        await queueOrderEmail(orderId, status, session);
      });
    }
    after(() =>
      processEmails(5)
        .then(() => undefined)
        .catch(() => undefined),
    );
    return NextResponse.json(result);
  } catch (error) {
    return fail(error);
  }
}
