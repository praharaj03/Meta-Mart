import { NextRequest, NextResponse } from "next/server";
import { getProduct } from "@/lib/catalog";
import { fail, HttpError } from "@/lib/http";
export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const data = await getProduct((await params).id);
    if (!data) throw new HttpError(404, "Product not found");
    return NextResponse.json(data);
  } catch (error) {
    return fail(error);
  }
}
