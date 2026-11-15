import { HttpError, textField } from "./http";
import { MAX_QUANTITY } from "./store";
export function parseItems(value: unknown) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 50)
    throw new HttpError(400, "Cart must contain 1–50 products");
  const result = new Map<string, number>();
  for (const item of value) {
    if (
      !item ||
      typeof item !== "object" ||
      typeof item.id !== "string" ||
      !/^[a-f\d]{24}$/i.test(item.id) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > MAX_QUANTITY
    )
      throw new HttpError(400, "Invalid cart item");
    const id = item.id.toLowerCase(),
      quantity = (result.get(id) || 0) + item.quantity;
    if (quantity > MAX_QUANTITY)
      throw new HttpError(400, "Quantity exceeds the per-product limit");
    result.set(id, quantity);
  }
  return [...result].map(([id, quantity]) => ({ id, quantity }));
}
export function parseAddress(value: unknown) {
  if (!value || typeof value !== "object")
    throw new HttpError(400, "Enter your delivery address");
  const fields = value as Record<string, unknown>;
  const phone = textField(fields.phone, "Indian mobile number", 14)
    .replace(/[\s+-]/g, "")
    .replace(/^91(?=\d{10}$)/, "");
  const pincode = textField(fields.pincode, "PIN code", 6);
  if (!/^[6-9]\d{9}$/.test(phone) || !/^[1-9]\d{5}$/.test(pincode))
    throw new HttpError(
      400,
      "Enter a valid Indian mobile number and six-digit PIN code",
    );
  return {
    name: textField(fields.name, "recipient name", 120),
    phone,
    address: textField(fields.address, "street address", 300, 5),
    city: textField(fields.city, "city", 100),
    state: textField(fields.state, "state", 100),
    pincode,
  };
}
