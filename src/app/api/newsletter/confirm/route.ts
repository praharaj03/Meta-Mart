import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Subscriber } from "@/models/Subscriber";
import { connectDB } from "@/lib/db";
import { fail, readBody, sameOrigin, HttpError } from "@/lib/http";
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const { token } = await readBody(req);
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token))
      throw new HttpError(400, "Invalid confirmation link");
    await connectDB();
    const record = await Subscriber.findOneAndUpdate(
      {
        tokenHash: createHash("sha256").update(token).digest("hex"),
        tokenExpiresAt: { $gt: new Date() },
        confirmed: false,
      },
      {
        $set: { confirmed: true, confirmedAt: new Date() },
        $unset: { tokenHash: 1, tokenExpiresAt: 1 },
      },
    );
    if (!record)
      throw new HttpError(400, "This link has expired or was already used");
    return NextResponse.json({ success: true });
  } catch (error) {
    return fail(error);
  }
}
