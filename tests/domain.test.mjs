import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
const load = createRequire(import.meta.url);
const ts = load("typescript");
// Run the actual TypeScript domain modules without a second copy of their logic.
load.extensions[".ts"] = (module, filename) =>
  module._compile(
    ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    filename,
  );
const { calculateTotals, previewCartQuote } = load("../src/lib/pricing.ts");
const { toPaise, formatINR } = load("../src/lib/currency.ts");
const { canCancel, canReturn, canTransition } = load(
  "../src/lib/order-policy.ts",
);
const { paymentMatches, paidOrderStatus } = load(
  "../src/lib/payment-policy.ts",
);
const { parseItems, parseAddress } = load("../src/lib/validation.ts");
const { readBody, emailField, sameOrigin } = load("../src/lib/http.ts");
const { NextRequest } = load("next/server");
test("money uses paise arithmetic and Indian rupee formatting", () => {
  assert.equal(toPaise(19.99), 1999);
  const q = calculateTotals([{ price: 19.99, quantity: 3 }]);
  assert.equal(q.subtotal, 59.97);
  assert.equal(q.total, 158.97);
  assert.equal(q.tax, 0);
  assert.match(formatINR(123456), /₹1,23,456/);
  for (const bad of [-1, NaN, Infinity]) assert.throws(() => toPaise(bad));
});
test("shipping boundary and discount cannot erase delivery", () => {
  assert.equal(calculateTotals([{ price: 498.99, quantity: 1 }]).shipping, 99);
  assert.equal(calculateTotals([{ price: 499, quantity: 1 }]).shipping, 0);
  assert.equal(calculateTotals([{ price: 100, quantity: 1 }], 1000).total, 99);
  assert.equal(calculateTotals([{ price: 499, quantity: 1 }], 499).total, 0);
});

test("cart previews retain verified prices and recalculate delivery and coupon rules", () => {
  const item = {
    id: "lamp",
    name: "Lamp",
    image: "/logo.png",
    price: 399,
    quantity: 1,
  };
  const verified = {
    items: [{ ...item, price: 449, quantity: 2 }],
    ...calculateTotals([{ price: 449, quantity: 2 }], 89.8),
    couponCode: "SAVE10",
    coupon: { discountType: "percent", discountValue: 10, minOrder: 500 },
  };
  const increased = previewCartQuote(
    [{ ...item, quantity: 3 }],
    "SAVE10",
    verified,
  );
  assert.equal(increased.subtotal, 1347);
  assert.equal(increased.shipping, 0);
  assert.equal(increased.discount, 134.7);
  assert.equal(increased.total, 1212.3);
  const decreased = previewCartQuote([item], "SAVE10", verified);
  assert.equal(decreased.subtotal, 449);
  assert.equal(decreased.shipping, 99);
  assert.equal(decreased.discount, 0);
  assert.equal(decreased.total, 548);
  assert.equal(previewCartQuote([item], "", verified).discount, 0);
  const flat = {
    ...verified,
    coupon: { discountType: "flat", discountValue: 1000, minOrder: 0 },
  };
  assert.equal(previewCartQuote([item], "SAVE10", flat).total, 99);
  assert.equal(previewCartQuote([item], "").total, 498);
});
test("cart IDs and quantities reject tampering and merge duplicate products", () => {
  const id = "abcdef123456abcdef123456";
  assert.deepEqual(
    parseItems([
      { id, quantity: 1, price: 0.01 },
      { id: id.toUpperCase(), quantity: 2 },
    ]),
    [{ id, quantity: 3 }],
  );
  for (const value of [
    [],
    null,
    [{ id, quantity: 0 }],
    [{ id, quantity: -1 }],
    [{ id, quantity: 1.5 }],
    [{ id, quantity: "2" }],
    [{ id, quantity: 100 }],
    [{ id: "bad", quantity: 1 }],
    [
      { id, quantity: 60 },
      { id, quantity: 60 },
    ],
  ])
    assert.throws(() => parseItems(value));
});
test("address validation accepts India and rejects invalid PIN/mobile values", () => {
  const address = {
    name: "Buyer",
    phone: "+919876543210",
    address: "12 Main Road",
    city: "Bhubaneswar",
    state: "Odisha",
    pincode: "751001",
  };
  assert.equal(parseAddress(address).phone, "9876543210");
  assert.throws(() => parseAddress({ ...address, pincode: "012345" }));
  assert.throws(() => parseAddress({ ...address, phone: "5551234567" }));
  assert.throws(() => parseAddress({ ...address, state: "" }));
});
test("cancellation cannot occur after dispatch", () => {
  for (const s of ["pending", "confirmed"]) assert.equal(canCancel(s), true);
  for (const s of [
    "shipped",
    "out_for_delivery",
    "delivered",
    "cancelled",
    "return_requested",
    "refunded",
  ])
    assert.equal(canCancel(s), false);
});
test("returns require a recorded delivery and respect the 30-day boundary", () => {
  const day = 86400000,
    delivered = new Date("2026-01-01T00:00:00Z");
  assert.equal(
    canReturn("delivered", delivered, delivered.getTime() + 30 * day),
    true,
  );
  assert.equal(
    canReturn("delivered", delivered, delivered.getTime() + 30 * day + 1),
    false,
  );
  assert.equal(
    canReturn("confirmed", delivered, delivered.getTime() + day),
    false,
  );
  assert.equal(canReturn("delivered", undefined), false);
  assert.equal(canReturn("delivered", new Date(Date.now() + day)), false);
});
test("payment must match amount, currency, owner and session", () => {
  const order = {
    orderId: "ORD-1",
    total: 123.45,
    userId: "user_1",
    stripeSessionId: "cs_1",
  };
  const session = {
    amount_total: 12345,
    currency: "inr",
    metadata: { orderId: "ORD-1", userId: "user_1" },
    id: "cs_1",
  };
  assert.equal(paymentMatches(order, session), true);
  for (const patch of [
    { amount_total: 1 },
    { currency: "usd" },
    { metadata: { userId: "user_2" } },
    { id: "cs_2" },
  ])
    assert.equal(paymentMatches(order, { ...session, ...patch }), false);
});
test("replayed payment confirmation cannot reverse later order states", () => {
  assert.equal(paidOrderStatus("pending"), "confirmed");
  for (const s of [
    "confirmed",
    "shipped",
    "delivered",
    "cancelled",
    "return_requested",
    "refunded",
  ])
    assert.equal(paidOrderStatus(s), s);
  assert.equal(canTransition("pending", "delivered"), false);
  assert.equal(canTransition("confirmed", "shipped"), true);
  assert.equal(canTransition("delivered", "confirmed"), false);
  assert.equal(canTransition("returned", "replacement_shipped"), true);
});
test("JSON input rejects oversized, malformed and wrong-content-type bodies", async () => {
  const request = (body, headers = { "content-type": "application/json" }) =>
    new NextRequest("http://localhost/api/test", {
      method: "POST",
      headers,
      body,
    });
  await assert.rejects(() => readBody(request("oops")), /Invalid JSON/);
  await assert.rejects(() => readBody(request("[]")), /Invalid JSON/);
  await assert.rejects(
    () => readBody(request("{}", { "content-type": "text/plain" })),
    /Expected JSON/,
  );
  await assert.rejects(
    () => readBody(request(JSON.stringify({ text: "a".repeat(100) })), 30),
    /too large/,
  );
  assert.deepEqual(await readBody(request('{"quantity":2}')), { quantity: 2 });
  assert.throws(() => emailField("invalid"));
  assert.equal(emailField("Buyer@Example.com"), "buyer@example.com");
});
test("cross-site mutations are rejected", () => {
  assert.throws(
    () =>
      sameOrigin(
        new NextRequest("http://localhost/api/test", {
          headers: { origin: "https://evil.example" },
        }),
      ),
    /origin/,
  );
  assert.doesNotThrow(() =>
    sameOrigin(
      new NextRequest("http://localhost/api/test", {
        headers: { origin: "http://localhost" },
      }),
    ),
  );
});
