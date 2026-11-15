import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
const load = createRequire(import.meta.url);
const ts = load("typescript");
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
const paymentPolicy = source("../src/lib/payment-policy.ts", {});
const auth = source("../src/lib/auth.ts", {
  "@clerk/nextjs/server": {},
  "./http": { HttpError },
});
const user = { id: "user-1", email: "owner@example.test" };
function matches(row, filter) {
  return Object.entries(filter).every(([key, expected]) => {
    if (key === "$or") return expected.some((branch) => matches(row, branch));
    if (expected && typeof expected === "object" && "$in" in expected)
      return expected.$in.some((v) =>
        v == null ? row[key] == null : row[key] === v,
      );
    return row[key] === expected;
  });
}
function fixture(legacy = false) {
  let row = {
    orderId: legacy ? "ORD1790926757953" : "ORD-new-uuid",
    userId: legacy ? undefined : user.id,
    userEmail: user.email,
    checkoutKey: legacy ? undefined : "user-1:checkout-1",
    total: legacy ? 323.9892 : 499,
    status: legacy ? "pending" : "confirmed",
    paymentStatus: legacy ? "unpaid" : "paid",
    paymentIntentId: legacy ? undefined : "pi-1",
    stripeSessionId: "cs-1",
    inventoryReserved: !legacy,
    items: [],
    history: [],
  };
  const checkout = {
    id: "cs-1",
    metadata: { orderId: row.orderId, ...(legacy ? {} : { userId: user.id }) },
    amount_total: legacy ? 29999 : 49900,
    currency: legacy ? "usd" : "inr",
    status: "complete",
    payment_status: "paid",
    payment_intent: "pi-1",
    livemode: false,
  };
  const effects = {
    restores: 0,
    jobs: [],
    refunds: [],
    expires: 0,
    retrieves: 0,
  };
  let failRefund = false;
  const Order = {
    db: {
      async transaction(work) {
        const before = structuredClone(row),
          previous = structuredClone(effects);
        try {
          await work({});
        } catch (error) {
          row = before;
          Object.assign(effects, previous);
          throw error;
        }
      },
    },
    findOne(filter) {
      const value = matches(row, filter) ? row : null;
      const query = Promise.resolve(value);
      query.session = () =>
        Promise.resolve(
          value
            ? {
                ...structuredClone(row),
                async save() {
                  const { save, ...data } = this;
                  row = structuredClone(data);
                  void save;
                },
              }
            : null,
        );
      query.orFail = () =>
        query.then((result) => {
          if (!result) throw new Error("Missing order");
          return result;
        });
      return query;
    },
    async updateOne(filter, update) {
      if (!matches(row, filter)) return;
      Object.assign(row, update.$set);
      if (update.$push?.history) row.history.push(update.$push.history);
    },
  };
  const stripe = {
    checkout: {
      sessions: {
        async retrieve() {
          effects.retrieves++;
          return structuredClone(checkout);
        },
        async expire() {
          effects.expires++;
          checkout.status = "expired";
          return structuredClone(checkout);
        },
      },
    },
    refunds: {
      async create(params, options) {
        if (failRefund) throw new Error("Stripe unavailable");
        assert.equal(params.payment_intent, "pi-1");
        const existing = effects.refunds.find(
          (refund) => refund.key === options.idempotencyKey,
        );
        if (!existing)
          effects.refunds.push({
            key: options.idempotencyKey,
            amount: checkout.amount_total,
            currency: checkout.currency,
          });
        return {
          id: "re-1",
          payment_intent: "pi-1",
          amount: checkout.amount_total,
          currency: checkout.currency,
          status: "succeeded",
        };
      },
    },
  };
  const outbox = {
    async queueOrderEmail(orderId, type) {
      effects.jobs.push({ orderId, type });
    },
  };
  const payments = source("../src/lib/payments.ts", {
    "@/models/Order": { Order },
    "./stripe": { getStripe: () => stripe },
    "./http": { HttpError },
    "./payment-policy": paymentPolicy,
    "./outbox": outbox,
  });
  const cancellation = source("../src/lib/cancel-order.ts", {
    "@/models/Order": { Order },
    "@/models/Coupon": {
      Coupon: {
        updateOne() {
          throw new Error("Unexpected coupon mutation");
        },
      },
    },
    "./auth": auth,
    "./order-policy": {
      canCancel: (status) => ["pending", "confirmed"].includes(status),
    },
    "./payment-policy": paymentPolicy,
    "./checkout": {
      async restoreStock() {
        effects.restores++;
      },
    },
    "./stripe": { getStripe: () => stripe },
    "./payments": payments,
    "./outbox": outbox,
    "./http": { HttpError },
  });
  return {
    get row() {
      return row;
    },
    checkout,
    effects,
    cancel: (who = user) =>
      cancellation.cancelOrder(row.orderId, "Ordered by mistake", who),
    failRefund: (value) => {
      failRefund = value;
    },
  };
}
test("legacy USD test order cancels and refunds its actual Stripe charge", async () => {
  const f = fixture(true);
  const result = await f.cancel();
  assert.equal(result.success, true);
  assert.equal(f.row.status, "refunded");
  assert.equal(f.row.paymentCurrency, "usd");
  assert.equal(f.row.paymentAmountMinor, 29999);
  assert.equal(f.row.paymentReconciliation, "legacy_test");
  assert.equal(f.row.total, 323.9892);
  assert.deepEqual(f.effects.refunds, [
    { key: `refund:${f.row.orderId}`, amount: 29999, currency: "usd" },
  ]);
  assert.deepEqual(
    f.effects.jobs.map((job) => job.type),
    ["cancelled"],
  );
});
test("new orders retain strict amount verification", async () => {
  const f = fixture();
  f.checkout.amount_total = 1;
  await assert.rejects(() => f.cancel(), /Payment does not match/);
  assert.equal(f.row.status, "confirmed");
  assert.equal(f.effects.refunds.length, 0);
  assert.equal(f.effects.restores, 0);
});
test("legacy reconciliation never accepts a live payment", async () => {
  const f = fixture(true);
  f.checkout.livemode = true;
  await assert.rejects(() => f.cancel(), /Payment does not match/);
  assert.equal(f.row.status, "pending");
  assert.equal(f.effects.refunds.length, 0);
});
test("another customer's request cannot retrieve or cancel the payment", async () => {
  const f = fixture(true);
  await assert.rejects(
    () => f.cancel({ id: "user-other", email: "other@example.test" }),
    /Order not found/,
  );
  assert.equal(f.effects.retrieves, 0);
  assert.equal(f.effects.refunds.length, 0);
});
test("a session belonging to a different order cannot be expired", async () => {
  const f = fixture(true);
  f.checkout.status = "open";
  f.checkout.payment_status = "unpaid";
  f.checkout.metadata.orderId = "ORD-other";
  await assert.rejects(() => f.cancel(), /Payment does not match/);
  assert.equal(f.effects.expires, 0);
});
test("repeated cancellation releases inventory and refunds only once", async () => {
  const f = fixture();
  await f.cancel();
  await f.cancel();
  assert.equal(f.row.status, "refunded");
  assert.equal(f.effects.restores, 1);
  assert.equal(f.effects.refunds.length, 1);
  assert.deepEqual(
    f.effects.jobs.map((job) => job.type),
    ["cancelled"],
  );
});
test("a provider failure preserves cancellation and a retry finishes the refund", async () => {
  const f = fixture();
  f.failRefund(true);
  assert.equal((await f.cancel()).refundPending, true);
  assert.equal(f.row.status, "cancelled");
  assert.equal(f.row.refundStatus, "pending_retry");
  f.failRefund(false);
  assert.equal((await f.cancel()).refundPending, false);
  assert.equal(f.row.status, "refunded");
  assert.equal(f.effects.restores, 1);
  assert.equal(f.effects.jobs.length, 1);
});

test("development hot reload replaces a cached model missing payment reconciliation fields", () => {
  const mongoose = load("mongoose");
  const previousEnvironment = process.env.NODE_ENV;
  mongoose.model(
    "Order",
    new mongoose.Schema({ orderId: String, total: Number }),
  );
  try {
    process.env.NODE_ENV = "development";
    const { Order } = source("../src/models/Order.ts", {
      mongoose: {
        default: mongoose,
        Schema: mongoose.Schema,
        models: mongoose.models,
      },
    });
    const order = new Order({
      orderId: "ORD1790926757953",
      total: 323.9892,
      paymentAmountMinor: 29999,
      paymentCurrency: "usd",
      paymentReconciliation: "legacy_test",
    });
    assert.equal(order.paymentAmountMinor, 29999);
    assert.equal(order.paymentCurrency, "usd");
    assert.equal(order.toObject().paymentReconciliation, "legacy_test");
  } finally {
    mongoose.deleteModel("Order");
    if (previousEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment;
  }
});
