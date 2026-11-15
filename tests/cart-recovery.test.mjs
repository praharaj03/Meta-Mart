import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";

const require = createRequire(import.meta.url);
const ts = require("typescript");
function source(path, dependencies) {
  const compiled = { exports: {} };
  const code = ts.transpileModule(
    fs.readFileSync(new URL(path, import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  new Function("require", "module", "exports", code)(
    (name) => {
      if (!(name in dependencies))
        throw new Error(`Unexpected dependency ${name}`);
      return dependencies[name];
    },
    compiled,
    compiled.exports,
  );
  return compiled.exports;
}
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const store = source("../src/lib/store.ts", {});
const currency = source("../src/lib/currency.ts", { "./store": store });
const pricing = source("../src/lib/pricing.ts", {
  "./currency": currency,
  "./store": store,
});
const validation = source("../src/lib/validation.ts", {
  "./http": { HttpError },
  "./store": store,
});
const recovery = source("../src/lib/cart-recovery.ts", {});
const oldId = "abcdef123456abcdef123450";
const currentId = "abcdef123456abcdef123451";
const product = {
  _id: currentId,
  name: "Desk lamp",
  image: "/lamp.png",
  price: 399,
  stock: 100,
  active: true,
};
const saved = {
  id: oldId,
  name: product.name,
  image: product.image,
  price: 0.01,
  quantity: 2,
};

function fixture(products = [product]) {
  const Product = {
    find(filter) {
      return {
        session() {
          return this;
        },
        async lean() {
          return products.filter((row) =>
            filter._id
              ? filter._id.$in.includes(row._id)
              : row.active !== false &&
                filter.$or.some(
                  ({ name, image }) => row.name === name && row.image === image,
                ),
          );
        },
      };
    },
  };
  return source("../src/lib/checkout.ts", {
    "@/models/Product": { Product },
    "@/models/Order": {},
    "@/models/Coupon": {},
    "@/models/BlockedUser": {},
    "./db": { async connectDB() {} },
    "./http": { HttpError },
    "./pricing": pricing,
    "./coupon": {
      async validateCoupon() {
        throw new Error("No coupon expected");
      },
    },
    "./validation": validation,
    "./cart-recovery": recovery,
  }).quoteCart;
}

test("saved cart IDs recover to a unique current product using server prices and stock", async () => {
  const quote = await fixture()([saved], "", undefined, true);
  assert.equal(quote.items[0].id, currentId);
  assert.equal(quote.items[0].quantity, 2);
  assert.equal(quote.items[0].price, 399);
  assert.equal(quote.items[0].trackedStock, true);
  assert.equal(quote.total, 798);
});

test("checkout keeps strict IDs and existing products cannot be redirected by saved metadata", async () => {
  await assert.rejects(fixture()([saved]), { status: 409 });
  const quote = await fixture()(
    [{ ...saved, id: currentId, name: "Something else" }],
    "",
    undefined,
    true,
  );
  assert.equal(quote.items[0].id, currentId);
  assert.equal(quote.items[0].name, product.name);
});

test("recovery does not revive inactive products or guess ambiguous replacements", async () => {
  const inactive = { ...product, _id: oldId, active: false };
  await assert.rejects(
    fixture([inactive, product])([saved], "", undefined, true),
    { status: 409 },
  );
  const duplicate = { ...product, _id: "abcdef123456abcdef123452" };
  await assert.rejects(
    fixture([product, duplicate])([saved], "", undefined, true),
    { status: 409 },
  );
  await assert.rejects(
    fixture()([{ ...saved, image: "/different.png" }], "", undefined, true),
    { status: 409 },
  );
});

test("recovered aliases merge quantities and keep stock and per-product limits", async () => {
  const quote = await fixture()(
    [saved, { ...saved, id: currentId, quantity: 3 }],
    "",
    undefined,
    true,
  );
  assert.equal(quote.items.length, 1);
  assert.equal(quote.items[0].quantity, 5);
  assert.equal(quote.total, 1995);
  await assert.rejects(
    fixture([{ ...product, stock: 4 }])(
      [saved, { ...saved, id: currentId, quantity: 3 }],
      "",
      undefined,
      true,
    ),
    { status: 409 },
  );
  await assert.rejects(
    fixture()(
      [
        { ...saved, quantity: 60 },
        { ...saved, id: currentId, quantity: 60 },
      ],
      "",
      undefined,
      true,
    ),
    { status: 400 },
  );
  await assert.rejects(
    fixture([{ ...product, stock: 0 }])([saved], "", undefined, true),
    { status: 409 },
  );
});
