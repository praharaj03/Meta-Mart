import { Resend } from "resend";
export function escapeHtml(value: unknown) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
}
export async function sendMail(
  to: string,
  subject: string,
  html: string,
  idempotencyKey?: string,
) {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL)
    return false;
  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send(
      { from: process.env.RESEND_FROM_EMAIL, to, subject, html },
      idempotencyKey ? { idempotencyKey } : undefined,
    );
    if (error) {
      console.error("[mail]", error.name);
      return false;
    }
    return true;
  } catch {
    console.error("[mail] Delivery failed");
    return false;
  }
}
export function mailConfigurationError() {
  return process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL
    ? null
    : "Email is temporarily unavailable";
}
