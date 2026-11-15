import { jsPDF } from "jspdf";
import { formatPDFCurrency } from "@/lib/currency";
import { OrderView } from "@/types/store";
export function generateReceipt(order: OrderView): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const width = doc.internal.pageSize.getWidth(),
    height = doc.internal.pageSize.getHeight(),
    margin = 44;
  let y = 0;
  function page() {
    doc.setFillColor(9, 13, 18);
    doc.rect(0, 0, width, height, "F");
    doc.setTextColor(232, 237, 242);
    doc.setFont("helvetica", "normal");
    y = 52;
  }
  function line(text: string, size = 11, bold = false) {
    doc.setFontSize(size);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    const lines = doc.splitTextToSize(text, width - 2 * margin);
    const needed = lines.length * (size + 6);
    if (y + needed > height - margin) {
      doc.addPage();
      page();
    }
    doc.text(lines, margin, y);
    y += needed + 5;
  }
  page();
  doc.setTextColor(52, 211, 153);
  line("MetaMart", 26, true);
  doc.setTextColor(232, 237, 242);
  line("ORDER RECEIPT", 14, true);
  line(order.orderId);
  line(new Date(order.createdAt).toLocaleString("en-IN"));
  line(
    `Payment: ${(order.paymentStatus || "awaiting reconciliation").replaceAll("_", " ")}`,
  );
  line(`Order status: ${order.status.replaceAll("_", " ")}`);
  if (order.refundStatus) line(`Refund: ${order.refundStatus}`);
  y += 12;
  line("DELIVER TO", 11, true);
  line(order.userName || "Customer");
  line(order.userEmail);
  line(order.address);
  y += 12;
  line("ITEMS", 11, true);
  for (const item of order.items) {
    line(item.name, 11, true);
    line(
      `${item.quantity} × ${formatPDFCurrency(item.price)} = ${formatPDFCurrency(item.price * item.quantity)}`,
    );
  }
  y += 12;
  if (order.subtotal != null)
    line(`Items (tax included): ${formatPDFCurrency(order.subtotal)}`);
  if (order.shipping != null)
    line(`Delivery: ${formatPDFCurrency(order.shipping)}`);
  if (order.couponDiscount)
    line(`Discount: -${formatPDFCurrency(order.couponDiscount)}`);
  line(`TOTAL: ${formatPDFCurrency(order.total)}`, 16, true);
  line("Currency: Indian rupees (INR). Applicable taxes included.", 9);
  y += 12;
  line("Payment and order status reflect the stored order record.", 9);
  line("For assistance: devopspraharaj25@gmail.com", 9);
  return doc;
}
export function downloadReceipt(order: OrderView) {
  generateReceipt(order).save(`MetaMart-Receipt-${order.orderId}.pdf`);
}
export function getReceiptBase64(order: OrderView) {
  return generateReceipt(order).output("datauristring");
}
