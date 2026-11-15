import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { Coupon } from "@/models/Coupon";
import { requireUser } from "@/lib/auth";
import { readBody, sameOrigin, textField, fail, HttpError } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { assertNotBlocked, parseAddress, quoteCart } from "@/lib/checkout";
import { getStripe } from "@/lib/stripe";
import { toPaise } from "@/lib/currency";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const user = await requireUser();
    await rateLimit(req, "checkout", 10, user.id);
    await assertNotBlocked(user.email);
    const body = await readBody(req);
    const requestId = textField(body.requestId, "checkout reference", 80);
    if (!/^[a-zA-Z0-9-]{16,80}$/.test(requestId))
      throw new HttpError(400, "Invalid checkout reference");
    const checkoutKey = `${user.id}:${requestId}`,
      stripe = getStripe();
    let order = await Order.findOne({ checkoutKey });
    if (!order) {
      const address = parseAddress(body.address),
        orderId = `ORD-${randomUUID()}`,
        expiresAt = new Date(Date.now() + 35 * 60_000);
      try {
        await Order.db.transaction(async (session) => {
          const quote = await quoteCart(body.items, body.couponCode, session);
          if (
            typeof body.expectedTotal !== "number" ||
            Math.round(body.expectedTotal * 100) !== toPaise(quote.total)
          )
            throw new HttpError(
              409,
              "Prices changed. Refresh checkout to review the new total before paying.",
            );
          for (const item of quote.items) {
            if (!item.trackedStock) continue;
            const result = await Product.updateOne(
              { _id: item.id, stock: { $gte: item.quantity } },
              { $inc: { stock: -item.quantity } },
              { session },
            );
            if (!result.modifiedCount)
              throw new HttpError(409, `Not enough stock for ${item.name}`);
          }
          if (quote.couponCode) {
            const result = await Coupon.updateOne(
              {
                code: quote.couponCode,
                $or: [
                  { maxUses: { $lte: 0 } },
                  { $expr: { $lt: ["$usedCount", "$maxUses"] } },
                ],
              },
              { $inc: { usedCount: 1 } },
              { session },
            );
            if (!result.modifiedCount)
              throw new HttpError(409, "Coupon usage limit reached");
          }
          await Order.create(
            [
              {
                orderId,
                checkoutKey,
                userId: user.id,
                userEmail: user.email,
                userName: address.name,
                items: quote.items,
                total: quote.total,
                subtotal: quote.subtotal,
                shipping: quote.shipping,
                tax: 0,
                currency: "inr",
                couponCode: quote.couponCode || undefined,
                couponDiscount: quote.discount,
                couponReserved: !!quote.couponCode,
                address: `${address.address}, ${address.city}, ${address.state} - ${address.pincode}`,
                shippingAddress: address,
                status: "pending",
                paymentStatus: "unpaid",
                inventoryReserved: true,
                reservationExpiresAt: expiresAt,
                history: [
                  {
                    status: "pending",
                    at: new Date(),
                    note: "Awaiting payment",
                  },
                ],
              },
            ],
            { session },
          );
        });
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
      }
      order = await Order.findOne({ checkoutKey });
    }
    if (!order)
      throw new HttpError(409, "Checkout is being prepared. Please retry.");
    if (order.status !== "pending")
      throw new HttpError(
        409,
        "This checkout has completed or expired. Return to your cart to start a new one.",
      );
    if (order.stripeSessionId) {
      const checkout = await stripe.checkout.sessions.retrieve(
        order.stripeSessionId,
      );
      if (checkout.status !== "open")
        throw new HttpError(
          409,
          "This checkout has completed or expired. Return to your cart to start a new one.",
        );
      return NextResponse.json({ url: checkout.url });
    }
    if (
      !order.reservationExpiresAt ||
      order.reservationExpiresAt.getTime() < Date.now() + 30 * 60_000
    )
      throw new HttpError(
        409,
        "Checkout reservation expired. Return to your cart to start a new one.",
      );
    const origin = process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin;
    // Stable parameters and key allow recovery after an ambiguous network failure.
    const checkout = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        payment_method_types: ["card"],
        customer_email: order.userEmail,
        line_items: [
          {
            price_data: {
              currency: "inr",
              product_data: {
                name: `MetaMart order ${order.orderId}`,
                description: `${order.items.length} product(s), delivery and any discount included`,
              },
              unit_amount: toPaise(order.total),
            },
            quantity: 1,
          },
        ],
        metadata: { orderId: order.orderId, userId: user.id },
        client_reference_id: order.orderId,
        expires_at: Math.floor(order.reservationExpiresAt.getTime() / 1000),
        success_url: `${origin}/orders?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/checkout?cancelled=1`,
      },
      { idempotencyKey: checkoutKey },
    );
    await Order.updateOne(
      { orderId: order.orderId },
      { $set: { stripeSessionId: checkout.id } },
    );
    return NextResponse.json({ url: checkout.url });
  } catch (error) {
    return fail(error);
  }
}
