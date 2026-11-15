import { NextRequest, NextResponse } from "next/server";
import { quoteCart } from "@/lib/checkout";
import { fail, readBody, sameOrigin } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    await rateLimit(req, "coupon", 15);
    const body = await readBody(req);
    return NextResponse.json(await quoteCart(body.items, body.code));
  } catch (error) {
    return fail(error);
  }
}
