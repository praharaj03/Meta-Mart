import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { Review } from "@/models/Review";
import { requireUser, ownerFilter } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, readBody, sameOrigin, textField, HttpError } from "@/lib/http";
import { connectDB } from "@/lib/db";
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const user = await requireUser();
    await rateLimit(req, "review", 5, user.id);
    const body = await readBody(req);
    const productId = textField(body.productId, "product", 24);
    if (
      !/^[a-f\d]{24}$/i.test(productId) ||
      !Number.isInteger(body.rating) ||
      Number(body.rating) < 1 ||
      Number(body.rating) > 5
    )
      throw new HttpError(400, "Choose a rating from 1 to 5");
    const comment = textField(body.comment, "review", 1000, 3);
    await connectDB();
    await Order.db.transaction(async (session) => {
      const order = await Order.findOne({
        ...ownerFilter(user),
        paymentStatus: "paid",
        status: {
          $in: ["confirmed", "shipped", "out_for_delivery", "delivered"],
        },
        "items.id": productId,
      })
        .sort({ createdAt: -1 })
        .session(session);
      if (!order) throw new HttpError(403, "A verified purchase is required");
      await Review.create(
        [
          {
            productId,
            orderId: order.orderId,
            customerEmail: user.email,
            customerName: user.displayName,
            rating: body.rating,
            comment,
          },
        ],
        { session },
      );
      const stats = await Review.aggregate([
        { $match: { productId: new Types.ObjectId(productId) } },
        {
          $group: {
            _id: null,
            rating: { $avg: "$rating" },
            count: { $sum: 1 },
          },
        },
      ]).session(session);
      if (stats[0])
        await Product.updateOne(
          { _id: productId },
          { $set: { rating: stats[0].rating, reviews: stats[0].count } },
          { session },
        );
    });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    if ((error as { code?: number }).code === 11000)
      return NextResponse.json(
        { error: "You have already reviewed this purchase" },
        { status: 409 },
      );
    return fail(error);
  }
}
