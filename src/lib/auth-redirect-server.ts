import "server-only";
import { headers } from "next/headers";
import { getAuthRedirect } from "./auth-redirect";

export async function getRequestAuthRedirect(value?: string) {
  const requestHeaders = await headers();
  const protocol =
    requestHeaders.get("x-forwarded-proto") === "https" ? "https" : "http";
  const origin = `${protocol}://${requestHeaders.get("host") ?? "localhost"}`;
  return getAuthRedirect(value, origin);
}
