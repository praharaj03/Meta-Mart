import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const modules = new Map();
function source(url) {
  if (modules.has(url.href)) return modules.get(url.href);
  const compiledModule = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(url, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  new Function("require", "module", "exports", code)(
    (name) => {
      if (name.startsWith("@/"))
        return source(new URL(`../src/${name.slice(2)}.ts`, import.meta.url));
      if (name.startsWith("./")) return source(new URL(`${name}.ts`, url));
      return require(name);
    },
    compiledModule,
    compiledModule.exports,
  );
  modules.set(url.href, compiledModule.exports);
  return compiledModule.exports;
}
const { generateReceipt, getReceiptBase64 } = source(
  new URL("../src/utils/generateReceipt.ts", import.meta.url),
);
const order = {
  orderId: "MM-20261125-10482",
  userName: "Aarav Sharma",
  userEmail: "aarav@example.test",
  address: "42, Park View Apartments\nIndiranagar, Bengaluru, Karnataka 560038",
  createdAt: "2026-11-25T15:02:00.000Z",
  status: "confirmed",
  paymentStatus: "paid",
  items: [
    {
      id: "headphones",
      name: "Studio wireless headphones",
      price: 2499,
      quantity: 1,
      image: "",
    },
    { id: "lamp", name: "Arc desk lamp", price: 1299, quantity: 1, image: "" },
    {
      id: "tote",
      name: "Everyday cotton tote",
      price: 449,
      quantity: 2,
      image: "",
    },
  ],
  subtotal: 4696,
  shipping: 0,
  couponDiscount: 469.6,
  total: 4226.4,
};
const pageText = (doc, page) =>
  doc.internal.pages[page].join("\n").replace(/\\([()\\])/g, "$1");
const allText = (doc) =>
  Array.from({ length: doc.getNumberOfPages() }, (_, index) =>
    pageText(doc, index + 1),
  ).join("\n");

test("the standard receipt fits one page and preserves its itemized amounts", () => {
  const doc = generateReceipt(order);
  assert.equal(doc.getNumberOfPages(), 1);
  const text = allText(doc);
  for (const value of [
    order.orderId,
    order.userName,
    "25 Nov 2026",
    "Payment received",
    "INR 898.00",
    "-INR 469.60",
    "INR 4,226.40",
    "Free",
    "Page 1 of 1",
  ])
    assert.ok(text.includes(value), `Missing receipt detail: ${value}`);
  assert.ok(getReceiptBase64(order).startsWith("data:application/pdf;"));
});

test("long orders retain every item, repeat table headings, and number their pages", () => {
  const items = Array.from({ length: 55 }, (_, index) => ({
    id: String(index),
    name: `Product ${String(index).padStart(2, "0")}`,
    price: 100,
    quantity: 1,
    image: "",
  }));
  const doc = generateReceipt({
    ...order,
    items,
    subtotal: 5500,
    couponDiscount: 0,
    total: 5500,
  });
  assert.ok(doc.getNumberOfPages() > 1);
  const text = allText(doc);
  for (const item of items)
    assert.ok(text.includes(item.name), `Missing ${item.name}`);
  assert.equal((text.match(/\(Order total\) Tj/g) || []).length, 1);
  for (let page = 1; page <= doc.getNumberOfPages(); page++) {
    const content = pageText(doc, page);
    assert.ok(content.includes(`Page ${page} of ${doc.getNumberOfPages()}`));
    if (/Product \d/.test(content)) assert.ok(content.includes("Unit price"));
  }
});

test("oversized names and addresses wrap across pages without clipping text", () => {
  const doc = generateReceipt({
    ...order,
    address: `${"Address line with a longer location description. ".repeat(240)}ADDRESS_END`,
    items: [
      {
        ...order.items[0],
        name: `${"Extended product description ".repeat(240)}PRODUCT_END`,
      },
    ],
  });
  const text = allText(doc);
  assert.ok(text.includes("ADDRESS_END"));
  assert.ok(text.includes("PRODUCT_END"));
  assert.ok(text.includes("INR 4,226.40"));
  for (let page = 1; page <= doc.getNumberOfPages(); page++) {
    const positions = [
      ...pageText(doc, page).matchAll(/(-?[\d.]+) (-?[\d.]+) Td/g),
    ];
    for (const [, x, y] of positions) {
      assert.ok(
        Number(x) >= 0 && Number(x) <= 595.3,
        `Text outside page ${page}`,
      );
      assert.ok(
        Number(y) >= 20 && Number(y) <= 820,
        `Text clipped on page ${page}`,
      );
    }
  }
});

test("unpaid, failed, refunded and legacy receipts preserve their payment state", () => {
  for (const [paymentStatus, label] of [
    ["unpaid", "Payment pending"],
    ["failed", "Payment failed"],
    ["refunded", "Refunded"],
    [undefined, "Awaiting reconciliation"],
  ]) {
    const doc = generateReceipt({
      ...order,
      paymentStatus,
      refundStatus: "pending_retry",
    });
    const text = allText(doc);
    assert.ok(text.includes(label));
    assert.ok(text.includes("Refund: Pending retry"));
    assert.ok(!text.includes("Payment received"));
  }
});
