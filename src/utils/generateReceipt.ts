import { jsPDF } from "jspdf";
import { formatPDFCurrency } from "@/lib/currency";
import {
  formatReceiptDate,
  formatReceiptStatus,
  getReceiptPayment,
} from "@/lib/receipt";
import { SUPPORT_EMAIL } from "@/lib/store";
import type { OrderView } from "@/types/store";

type Color = [number, number, number];
const ink: Color = [24, 44, 42];
const muted: Color = [101, 117, 110];
const green: Color = [19, 118, 91];
const rule: Color = [225, 233, 228];

export function generateReceipt(order: OrderView): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = width - margin * 2;
  const bottom = height - 74;
  const right = width - margin;
  const payment = getReceiptPayment(order.paymentStatus);
  let y = 0;

  doc.setProperties({
    title: `MetaMart receipt - ${order.orderId}`,
    subject: "Order receipt",
    author: "MetaMart",
    creator: "MetaMart",
  });

  function text(
    value: string,
    x: number,
    baseline: number,
    size = 10,
    bold = false,
    color: Color = ink,
    align: "left" | "center" | "right" = "left",
  ) {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
    doc.text(value, x, baseline, { align });
  }

  function wrap(
    value: string,
    maxWidth: number,
    size = 10,
    bold = false,
  ): string[] {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    return doc.splitTextToSize(value, maxWidth);
  }

  function horizontalLine(at: number, from = margin, to = right) {
    doc.setDrawColor(...rule);
    doc.setLineWidth(0.6);
    doc.line(from, at, to, at);
  }

  function header(continued = false) {
    doc.setFillColor(52, 211, 153);
    doc.rect(0, 0, width, 4, "F");
    text("Meta", margin, 55, 24, true);
    const metaWidth = doc.getTextWidth("Meta");
    text("Mart.", margin + metaWidth, 55, 24, true, green);
    text("Everyday essentials, considered.", margin, 74, 8.5, false, muted);
    text("ORDER RECEIPT", right, 51, 9, true, muted, "right");
    if (continued) {
      text("Continued", right, 70, 9, false, muted, "right");
      horizontalLine(89);
    }
    y = 111;
  }

  function newPage() {
    doc.addPage();
    header(true);
  }

  function ensureRoom(needed: number) {
    if (y + needed > bottom) newPage();
  }

  header();
  text("Order receipt", margin, 124, 26, true);
  text("Thank you for shopping with MetaMart.", margin, 145, 10, false, muted);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  const badgeWidth = doc.getTextWidth(payment.label) + 24;
  const badgeColors: Record<typeof payment.tone, { fill: Color; text: Color }> =
    {
      success: { fill: [237, 248, 241], text: [21, 99, 71] },
      pending: { fill: [255, 248, 230], text: [136, 88, 24] },
      danger: { fill: [255, 241, 241], text: [170, 53, 53] },
      neutral: { fill: [243, 245, 244], text: [81, 99, 91] },
    };
  const badge = badgeColors[payment.tone];
  doc.setFillColor(...badge.fill);
  doc.roundedRect(right - badgeWidth, 109, badgeWidth, 26, 4, 4, "F");
  text(payment.label, right - 12, 126, 9, true, badge.text, "right");

  const metadata = [
    { label: "Order number", value: order.orderId, width: 212 },
    {
      label: "Order date",
      value: formatReceiptDate(order.createdAt),
      width: 142,
    },
    {
      label: "Order status",
      value: formatReceiptStatus(order.status),
      width: contentWidth - 354,
    },
  ];
  const metadataLines = metadata.map((field) =>
    wrap(field.value, field.width - 26, 10, true),
  );
  const metadataHeight =
    37 + Math.max(...metadataLines.map((lines) => lines.length)) * 13;
  doc.setFillColor(247, 249, 248);
  doc.roundedRect(margin, 168, contentWidth, metadataHeight, 6, 6, "F");
  let fieldX = margin + 14;
  metadata.forEach((field, index) => {
    text(field.label, fieldX, 187, 8.5, false, muted);
    metadataLines[index].forEach((line, lineIndex) =>
      text(line, fieldX, 205 + lineIndex * 13, 10, true),
    );
    fieldX += field.width;
  });
  y = 168 + metadataHeight + 30;

  const leftWidth = 268;
  const paymentX = margin + 316;
  const paymentWidth = contentWidth - 316;
  type DetailLine = { value: string; label?: boolean; bold?: boolean };
  const deliveryLines: DetailLine[] = [
    { value: "DELIVER TO", label: true },
    { value: "" },
    ...wrap(order.userName || "Customer", leftWidth, 11, true).map((value) => ({
      value,
      bold: true,
    })),
    ...wrap(order.userEmail, leftWidth).map((value) => ({ value })),
    ...wrap(order.address || "", leftWidth).map((value) => ({ value })),
  ];
  const paymentLines: DetailLine[] = [
    { value: "PAYMENT DETAILS", label: true },
    { value: "" },
    ...wrap(payment.label, paymentWidth, 11, true).map((value) => ({
      value,
      bold: true,
    })),
    { value: "Indian rupees (INR)" },
    ...(order.refundStatus
      ? wrap(
          `Refund: ${formatReceiptStatus(order.refundStatus)}`,
          paymentWidth,
        ).map((value) => ({ value }))
      : []),
  ];
  for (
    let index = 0;
    index < Math.max(deliveryLines.length, paymentLines.length);
    index++
  ) {
    ensureRoom(18);
    for (const [line, x] of [
      [deliveryLines[index], margin],
      [paymentLines[index], paymentX],
    ] as const) {
      if (!line?.value) continue;
      text(
        line.value,
        x,
        y,
        line.label ? 8.5 : line.bold ? 11 : 10,
        !!(line.label || line.bold),
        line.label ? muted : ink,
      );
    }
    y += 16;
  }
  y += 22;
  ensureRoom(96);
  text("Order details", margin, y, 12, true);
  const itemCount = order.items.reduce(
    (count, item) => count + item.quantity,
    0,
  );
  text(
    `${itemCount} ${itemCount === 1 ? "item" : "items"}`,
    right,
    y,
    9,
    false,
    muted,
    "right",
  );
  y += 16;

  const itemX = margin + 12;
  const quantityX = margin + 291;
  const unitX = margin + 399;
  const amountX = right - 12;
  const itemWidth = 244;

  function tableHeader() {
    doc.setFillColor(243, 246, 244);
    doc.roundedRect(margin, y, contentWidth, 29, 4, 4, "F");
    text("Item", itemX, y + 19, 9, true, muted);
    text("Qty", quantityX, y + 19, 9, true, muted, "center");
    text("Unit price", unitX, y + 19, 9, true, muted, "right");
    text("Amount", amountX, y + 19, 9, true, muted, "right");
    y += 29;
  }
  function continueTable() {
    newPage();
    tableHeader();
  }
  tableHeader();

  for (const item of order.items) {
    const lines = wrap(item.name || "Item", itemWidth, 10);
    const fullHeight = Math.max(44, lines.length * 14 + 22);
    const pageCapacity = bottom - 140;
    if (y + fullHeight > bottom && fullHeight <= pageCapacity) continueTable();
    let offset = 0;
    while (offset < lines.length) {
      if (bottom - y < 44) continueTable();
      const count = Math.min(
        lines.length - offset,
        Math.floor((bottom - y - 22) / 14),
      );
      const rowHeight = Math.max(44, count * 14 + 22);
      for (let index = 0; index < count; index++) {
        text(lines[offset + index], itemX, y + 21 + index * 14);
      }
      if (offset === 0) {
        text(
          String(item.quantity),
          quantityX,
          y + 21,
          10,
          false,
          ink,
          "center",
        );
        text(
          formatPDFCurrency(item.price),
          unitX,
          y + 21,
          9,
          false,
          muted,
          "right",
        );
        text(
          formatPDFCurrency(item.price * item.quantity),
          amountX,
          y + 21,
          9,
          true,
          ink,
          "right",
        );
      }
      y += rowHeight;
      horizontalLine(y);
      offset += count;
      if (offset < lines.length) continueTable();
    }
  }

  const totals = [
    ...(order.subtotal != null
      ? [["Subtotal", formatPDFCurrency(order.subtotal)]]
      : []),
    ...(order.shipping != null
      ? [
          [
            "Delivery",
            order.shipping === 0 ? "Free" : formatPDFCurrency(order.shipping),
          ],
        ]
      : []),
    ...(order.couponDiscount
      ? [["Discount", `-${formatPDFCurrency(order.couponDiscount)}`]]
      : []),
  ];
  y += 22;
  ensureRoom(totals.length * 23 + 128);
  const totalsX = right - 230;
  text("All amounts are in Indian rupees.", margin, y + 13, 8.5, false, muted);
  text(
    "Applicable taxes are included in item prices.",
    margin,
    y + 28,
    8.5,
    false,
    muted,
  );
  for (const [label, value] of totals) {
    const color = label === "Discount" ? green : muted;
    text(label, totalsX, y + 13, 10, false, color);
    text(
      value,
      right - 12,
      y + 13,
      10,
      false,
      label === "Discount" ? green : ink,
      "right",
    );
    y += 23;
  }
  y += 7;
  doc.setFillColor(239, 248, 243);
  doc.roundedRect(totalsX - 12, y, right - totalsX + 12, 45, 5, 5, "F");
  text("Order total", totalsX, y + 28, 11, true);
  text(
    formatPDFCurrency(order.total),
    right - 12,
    y + 28,
    16,
    true,
    green,
    "right",
  );
  y += 73;
  horizontalLine(y);
  text("Good things, delivered.", margin, y + 24, 11, true);
  text(
    "Keep this receipt for your records.",
    margin,
    y + 41,
    8.5,
    false,
    muted,
  );
  text(
    "Need a hand with your order?",
    right,
    y + 24,
    8.5,
    false,
    muted,
    "right",
  );
  text(SUPPORT_EMAIL, right, y + 41, 9, false, green, "right");

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    horizontalLine(height - 48);
    text("MetaMart  /  Order receipt", margin, height - 31, 8, false, muted);
    text(
      `Page ${page} of ${pageCount}`,
      right,
      height - 31,
      8,
      false,
      muted,
      "right",
    );
  }
  return doc;
}

export function downloadReceipt(order: OrderView) {
  generateReceipt(order).save(`MetaMart-Receipt-${order.orderId}.pdf`);
}

export function getReceiptBase64(order: OrderView) {
  return generateReceipt(order).output("datauristring");
}
