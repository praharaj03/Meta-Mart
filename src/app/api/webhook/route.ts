import { NextRequest, NextResponse, after } from "next/server";
import { processEmails } from "@/lib/outbox";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { confirmPayment, recordRefund } from "@/lib/payments";
import { releaseReservation } from "@/lib/checkout";
import { connectDB } from "@/lib/db";
import { fail, HttpError } from "@/lib/http";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  let event: Stripe.Event;
  try {
    if (!process.env.STRIPE_WEBHOOK_SECRET)
      throw new HttpError(503, "Webhook is unavailable");
    const signature = req.headers.get("stripe-signature");
    if (!signature) throw new HttpError(400, "Missing signature");
    const body = await req.text();
    if (body.length > 1_000_000) throw new HttpError(413, "Payload too large");
    try {
      event = getStripe().webhooks.constructEvent(
        body,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET,
      );
    } catch {
      throw new HttpError(400, "Invalid signature");
    }
    if (process.env.DEMO_MODE !== "false" && event.livemode)
      throw new HttpError(400, "Live payments are disabled for this showcase");
    await connectDB();
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      await confirmPayment(event.data.object as Stripe.Checkout.Session);
    } else if (
      event.type === "checkout.session.expired" ||
      event.type === "checkout.session.async_payment_failed"
    ) {
      const checkout = event.data.object as Stripe.Checkout.Session;
      if (checkout.metadata?.orderId)
        await releaseReservation(checkout.metadata.orderId);
    } else if (
      event.type === "refund.updated" ||
      event.type === "refund.created"
    ) {
      const refund = event.data.object as Stripe.Refund;
      await recordRefund(refund);
    }
    after(() =>
      processEmails(5)
        .then(() => undefined)
        .catch(() => undefined),
    );
    return NextResponse.json({ received: true });
  } catch (error) {
    return fail(error);
  }
}
