import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { BlockedUser } from "@/models/BlockedUser";
import { connectDB } from "@/lib/db";
import { fail } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    await rateLimit(req, "blocked", 30, user.id);
    await connectDB();
    return NextResponse.json({
      blocked: !!(await BlockedUser.exists({ email: user.email })),
    });
  } catch (error) {
    return fail(error);
  }
}
