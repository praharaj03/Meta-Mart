import { createRequire } from "node:module";
import mongoose from "mongoose";
import Stripe from "stripe";
const load = createRequire(import.meta.url);
load("@next/env").loadEnvConfig(process.cwd());
if (!process.env.MONGODB_URI || !process.env.STRIPE_SECRET_KEY)
  throw new Error("Database and Stripe configuration are required");
const apply = process.argv.includes("--apply");
await mongoose.connect(process.env.MONGODB_URI);
try {
  const orders = mongoose.connection.collection("orders");
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const cursor = orders.find({
    stripeSessionId: { $type: "string" },
    paymentStatus: { $exists: false },
  });
  let verified = 0,
    skipped = 0;
  for await (const order of cursor) {
    const session = await stripe.checkout.sessions.retrieve(
      order.stripeSessionId,
    );
    if (
      !["paid", "no_payment_required"].includes(session.payment_status) ||
      session.currency !== "inr" ||
      session.amount_total !== Math.round(order.total * 100) ||
      session.metadata?.orderId !== order.orderId
    ) {
      skipped++;
      continue;
    }
    verified++;
    if (apply)
      await orders.updateOne(
        { _id: order._id, paymentStatus: { $exists: false } },
        {
          $set: {
            paymentStatus: "paid",
            currency: "inr",
            userEmail: String(order.userEmail).toLowerCase(),
            ...(typeof session.payment_intent === "string"
              ? { paymentIntentId: session.payment_intent }
              : {}),
          },
        },
      );
  }
  console.log(
    JSON.stringify(
      { mode: apply ? "apply" : "read-only", verified, skipped },
      null,
      2,
    ),
  );
} finally {
  await mongoose.disconnect();
}
