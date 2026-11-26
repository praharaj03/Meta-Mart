export function formatReceiptDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatReceiptStatus(value: string) {
  const text = value.replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function getReceiptPayment(status?: string) {
  switch (status) {
    case "paid":
      return { label: "Payment received", tone: "success" } as const;
    case "unpaid":
      return { label: "Payment pending", tone: "pending" } as const;
    case "failed":
      return { label: "Payment failed", tone: "danger" } as const;
    case "refunded":
      return { label: "Refunded", tone: "neutral" } as const;
    default:
      return { label: "Awaiting reconciliation", tone: "neutral" } as const;
  }
}
