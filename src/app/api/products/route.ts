import { NextRequest, NextResponse } from "next/server";
import { listProducts } from "@/lib/catalog";
import { fail, HttpError } from "@/lib/http";
export async function GET(req: NextRequest) {
  try {
    const p = req.nextUrl.searchParams;
    function number(key: string, fallback?: number) {
      const value = p.get(key);
      if (value === null || value === "") return fallback;
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0)
        throw new HttpError(400, "Invalid filter");
      return n;
    }
    const page = number("page", 1)!,
      limit = number("limit", 12)!;
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > 10000 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 48
    )
      throw new HttpError(400, "Invalid page");
    return NextResponse.json(
      await listProducts({
        q: p.get("q")?.slice(0, 100),
        category: p.get("category")?.slice(0, 100),
        sort: p.get("sort") || "newest",
        page,
        limit,
        min: number("min"),
        max: number("max"),
        rating: number("rating"),
      }),
      { headers: { "Cache-Control": "private, max-age=15" } },
    );
  } catch (error) {
    return fail(error);
  }
}
