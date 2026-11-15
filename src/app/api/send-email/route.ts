import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Transactional email is sent automatically from verified order events.",
    },
    { status: 410 },
  );
}
