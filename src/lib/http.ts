import { NextRequest, NextResponse } from "next/server";
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function fail(error: unknown) {
  if (error instanceof HttpError)
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  console.error(
    "[api]",
    error instanceof Error ? error.message : "Unknown error",
  );
  return NextResponse.json(
    { error: "Unable to complete your request. Please try again." },
    { status: 500 },
  );
}
export async function readBody(
  req: NextRequest,
  maxBytes = 32_768,
): Promise<Record<string, unknown>> {
  if (!req.headers.get("content-type")?.includes("application/json"))
    throw new HttpError(415, "Expected JSON");
  if (Number(req.headers.get("content-length")) > maxBytes)
    throw new HttpError(413, "Request is too large");
  const reader = req.body?.getReader();
  if (!reader) throw new HttpError(400, "Missing request body");
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new HttpError(413, "Request is too large");
    }
    chunks.push(value);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!body || typeof body !== "object" || Array.isArray(body))
      throw new Error();
    return body;
  } catch {
    throw new HttpError(400, "Invalid JSON");
  }
}
export function textField(
  value: unknown,
  label: string,
  max: number,
  min = 1,
): string {
  if (
    typeof value !== "string" ||
    value.trim().length < min ||
    value.trim().length > max
  )
    throw new HttpError(400, `Enter a valid ${label}`);
  return value.trim();
}
export function emailField(value: unknown): string {
  const email = textField(value, "email address", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new HttpError(400, "Enter a valid email address");
  return email;
}
export function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  const expected = new URL(process.env.NEXT_PUBLIC_SITE_URL || req.url).origin;
  if (origin && origin !== expected && origin !== req.nextUrl.origin)
    throw new HttpError(403, "Invalid request origin");
}
