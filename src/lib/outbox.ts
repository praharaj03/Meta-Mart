import { ClientSession } from "mongoose";
import { EmailJob } from "@/models/EmailJob";
import { Order } from "@/models/Order";
import { sendOrderEmail } from "./email";
export async function queueOrderEmail(
  orderId: string,
  type: string,
  session: ClientSession,
) {
  const key = `${orderId}:${type}`;
  await EmailJob.updateOne(
    { key },
    {
      $setOnInsert: {
        key,
        orderId,
        type,
        status: "pending",
        availableAt: new Date(),
      },
    },
    { upsert: true, session },
  );
}
export async function processEmails(limit = 20) {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) return 0;
  let sent = 0;
  for (let i = 0; i < limit; i++) {
    const job = await EmailJob.findOneAndUpdate(
      {
        status: { $in: ["pending", "sending"] },
        availableAt: { $lte: new Date() },
      },
      {
        $set: {
          status: "sending",
          availableAt: new Date(Date.now() + 5 * 60_000),
        },
        $inc: { attempts: 1 },
      },
      { returnDocument: "after", sort: { availableAt: 1 } },
    );
    if (!job) break;
    const order = await Order.findOne({ orderId: job.orderId }).lean();
    const ok = order && (await sendOrderEmail(order, job.type, job.key));
    await EmailJob.updateOne(
      { _id: job._id },
      {
        $set: ok
          ? { status: "sent", sentAt: new Date() }
          : {
              status: "pending",
              availableAt: new Date(
                Date.now() +
                  Math.min(24 * 60, 2 ** Math.min(job.attempts, 10)) * 60_000,
              ),
            },
      },
    );
    if (ok) sent++;
  }
  return sent;
}
