import { NextRequest, NextResponse } from "next/server";
import { requireUser, ownerFilter } from "@/lib/auth";
import { Order } from "@/models/Order";
import { connectDB } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { confirmPayment } from "@/lib/payments";
import { rateLimit } from "@/lib/rate-limit";
import { fail, HttpError } from "@/lib/http";
export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    await rateLimit(req, "verify", 30, user.id);
    await connectDB();
    const id = req.nextUrl.searchParams.get("session_id");
    if (!id || !/^cs_[a-zA-Z0-9_]{1,200}$/.test(id))
      throw new HttpError(400, "Invalid checkout session");
    const order = await Order.findOne({
      stripeSessionId: id,
      ...ownerFilter(user),
    });
    if (!order) throw new HttpError(404, "Order not found");
    const checkout = await getStripe().checkout.sessions.retrieve(id);
    await confirmPayment(checkout);
    return NextResponse.json(
      {
        paid:
          checkout.payment_status === "paid" ||
          checkout.payment_status === "no_payment_required",
        orderId: order.orderId,
        purchasedItems: order.items.map(({ id, quantity }) => ({
          id,
          quantity,
        })),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return fail(error);
  }
}
