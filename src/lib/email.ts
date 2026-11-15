import { sendMail, escapeHtml } from "./mailer";
import { formatINR } from "./currency";
import { STORE_URL, SUPPORT_EMAIL } from "./store";
type MailOrder = {
  orderId: string;
  userEmail: string;
  userName?: string;
  total: number;
  address?: string;
  cancelReason?: string;
  returnReason?: string;
  refundStatus?: string;
  status?: string;
  items: { name: string; price: number; quantity: number }[];
};
export async function sendOrderEmail(
  order: MailOrder,
  type: string,
  key?: string,
) {
  const titles: Record<string, string> = {
    purchase: "Payment received",
    delivery: "Order delivered",
    cancelled: "Order cancelled",
    return_requested: "Return requested",
    replacement_requested: "Replacement requested",
  };
  const messages: Record<string, string> = {
    purchase: ["cancelled", "refunded"].includes(order.status || "")
      ? "Payment was received for an order that has since been cancelled. Check Orders for refund progress."
      : "Your payment is confirmed. We will update your order when it is dispatched.",
    delivery:
      "Your order has been marked delivered. You can request a return within 30 days of delivery.",
    cancelled:
      "Your order has been cancelled. Any captured payment will be refunded to the original payment method. Check Orders for refund progress; processing times depend on your bank.",
    return_requested:
      "We received your return request. Our team will arrange the next steps. A refund is issued after the return is received and checked.",
    replacement_requested:
      "We received your replacement request. Our team will arrange the next steps.",
  };
  const title = titles[type] || "Order update";
  const rows = order.items
    .map(
      (item) =>
        `<tr><td style="padding:10px 0">${escapeHtml(item.name)} × ${item.quantity}</td><td style="text-align:right">${formatINR(item.price * item.quantity)}</td></tr>`,
    )
    .join("");
  const html = `<!doctype html><html><body style="margin:0;background:#090d12;color:#e8edf2;font-family:Arial,sans-serif;padding:24px"><main style="max-width:560px;margin:auto;background:#121a23;border:1px solid #293441;border-radius:16px;padding:28px"><p style="color:#34d399;font-size:22px;font-weight:bold">MetaMart</p><h1 style="font-size:24px">${title}</h1><p>Hello ${escapeHtml(order.userName || "there")},</p><p style="line-height:1.7">${messages[type] || "Your order has been updated."}</p><p>Order: ${escapeHtml(order.orderId)}</p><table style="width:100%;font-size:14px">${rows}</table><p style="font-weight:bold">Total: ${formatINR(order.total)}</p><p style="line-height:1.7">${escapeHtml(order.address)}</p><a href="${STORE_URL}/orders" style="color:#34d399">View your orders</a><p style="font-size:12px;color:#a7b5c4">Questions? ${SUPPORT_EMAIL}</p></main></body></html>`;
  return sendMail(
    order.userEmail,
    `${title} · ${order.orderId} | MetaMart`,
    html,
    key,
  );
}
export const sendPurchaseEmail = (order: MailOrder) =>
  sendOrderEmail(order, "purchase");
export const sendDeliveryEmail = (order: MailOrder) =>
  sendOrderEmail(order, "delivery");
export const sendOrderStatusEmail = (order: MailOrder, status: string) =>
  sendOrderEmail(order, status);
