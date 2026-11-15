export { SHIPPING_FREE_THRESHOLD, STANDARD_SHIPPING } from "./store";
const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});
export const formatINR = (amount: number) =>
  rupees.format(Number.isFinite(amount) ? amount : 0);
export const formatPDFCurrency = (amount: number) =>
  `INR ${new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}`;
export function toPaise(amount: number): number {
  const value = Math.round(amount * 100);
  if (!Number.isFinite(amount) || amount < 0 || !Number.isSafeInteger(value))
    throw new Error("Invalid price");
  return value;
}
