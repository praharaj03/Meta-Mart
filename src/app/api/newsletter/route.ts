import { randomBytes, createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Subscriber } from "@/models/Subscriber";
import { readBody, emailField, sameOrigin, fail, HttpError } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { sendMail } from "@/lib/mailer";
import { STORE_URL } from "@/lib/store";
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    await rateLimit(req, "newsletter", 3);
    const { email: raw } = await readBody(req);
    const email = emailField(raw);
    if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL)
      throw new HttpError(503, "Newsletter signup is temporarily unavailable");
    const existing = await Subscriber.findOne({ email });
    if (!existing?.confirmed) {
      const token = randomBytes(32).toString("hex");
      const tokenHash = createHash("sha256").update(token).digest("hex");
      const record = await Subscriber.findOneAndUpdate(
        { email, confirmed: { $ne: true } },
        {
          $set: {
            tokenHash,
            tokenExpiresAt: new Date(Date.now() + 86_400_000),
          },
          $setOnInsert: { email, confirmed: false },
        },
        { upsert: true, returnDocument: "after" },
      );
      const ok = await sendMail(
        email,
        "Confirm your MetaMart subscription",
        `<p>Please confirm you want MetaMart promotional news and offers.</p><p><a href="${STORE_URL}/newsletter/confirm?token=${token}">Confirm subscription</a></p><p>This link expires in 24 hours. Ignore this email if you did not request it.</p>`,
        `newsletter:${record._id}:${tokenHash}`,
      );
      if (!ok)
        throw new HttpError(
          503,
          process.env.RESEND_FROM_EMAIL?.includes("@resend.dev")
            ? "This demo sender can deliver only to the Resend account owner. Use that email address to test signup."
            : "Unable to send confirmation. Please try again later.",
        );
    }
    return NextResponse.json({
      message:
        "Check your inbox for a confirmation link if you are not already subscribed.",
    });
  } catch (error) {
    return fail(error);
  }
}
