import { RETURN_DAYS } from "./store";
export function canCancel(status: string) {
  return status === "pending" || status === "confirmed";
}
export function canReturn(
  status: string,
  deliveredAt?: string | Date | null,
  now = Date.now(),
) {
  if (status !== "delivered" || !deliveredAt) return false;
  const delivered = new Date(deliveredAt).getTime();
  return (
    Number.isFinite(delivered) &&
    now >= delivered &&
    now <= delivered + RETURN_DAYS * 86_400_000
  );
}
export function canTransition(from: string, to: string) {
  const transitions: Record<string, string[]> = {
    confirmed: ["shipped"],
    shipped: ["out_for_delivery", "delivered"],
    out_for_delivery: ["delivered"],
    return_requested: ["pickup_scheduled"],
    replacement_requested: ["pickup_scheduled"],
    pickup_scheduled: ["returned"],
    returned: ["replacement_shipped"],
    replacement_shipped: ["delivered"],
  };
  return transitions[from]?.includes(to) ?? false;
}
