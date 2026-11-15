import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { Product } from "@/models/Product";
import { connectDB } from "@/lib/db";
import { fail, readBody, sameOrigin, HttpError } from "@/lib/http";
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    sameOrigin(req);
    await requireAdmin();
    const { id } = await params;
    if (!/^[a-f\d]{24}$/i.test(id)) throw new HttpError(400, "Invalid product");
    const body = await readBody(req);
    if (
      !Number.isInteger(body.stock) ||
      Number(body.stock) < 0 ||
      Number(body.stock) > 1_000_000
    )
      throw new HttpError(400, "Enter a valid stock count");
    await connectDB();
    const result = await Product.updateOne(
      { _id: id },
      { $set: { stock: body.stock } },
      { runValidators: true },
    );
    if (!result.matchedCount) throw new HttpError(404, "Product not found");
    return NextResponse.json({ success: true });
  } catch (error) {
    return fail(error);
  }
}
