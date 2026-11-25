import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { connectDB } from "./db";
import { RateLimit } from "@/models/RateLimit";
import { HttpError } from "./http";
export async function rateLimit(
  req: NextRequest,
  scope: string,
  max = 20,
  userId?: string,
) {
  const window = 60_000;
  const identity =
    userId ||
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    "anonymous";
  const bucket = Math.floor(Date.now() / window);
  const key = createHash("sha256")
    .update(`${scope}:${identity}:${bucket}`)
    .digest("hex");
  await connectDB();
  let record;
  try {
    record = await RateLimit.findOneAndUpdate(
      { _id: key },
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt: new Date((bucket + 2) * window) },
      },
      { upsert: true, returnDocument: "after" },
    );
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    record = await RateLimit.findOneAndUpdate(
      { _id: key },
      { $inc: { count: 1 } },
      { returnDocument: "after" },
    );
  }
  if (!record || record.count > max)
    throw new HttpError(
      429,
      "Too many requests. Please try again in a minute.",
    );
}
