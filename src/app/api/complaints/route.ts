import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { Complaint } from "@/models/Complaint";
import { fail, readBody, sameOrigin, textField, emailField } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const { userId } = await auth();
    await rateLimit(req, "contact", 5, userId || undefined);
    const body = await readBody(req);
    const complaint = await Complaint.create({
      name: textField(body.name, "name", 120),
      email: emailField(body.email),
      subject: textField(body.subject, "subject", 200),
      message: textField(body.message, "message", 5000, 10),
      userId: userId || "guest",
    });
    return NextResponse.json({ id: complaint._id }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
