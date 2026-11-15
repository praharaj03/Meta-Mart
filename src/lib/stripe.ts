import Stripe from "stripe";
import { HttpError } from "./http";
export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new HttpError(503, "Payments are temporarily unavailable");
  if (
    process.env.DEMO_MODE !== "false" &&
    !key.startsWith("sk_test_") &&
    !key.startsWith("rk_test_")
  ) {
    throw new HttpError(
      503,
      "This showcase accepts Stripe test-mode keys only",
    );
  }
  return new Stripe(key);
}
