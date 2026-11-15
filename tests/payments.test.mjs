import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
const load = createRequire(import.meta.url),
  ts = load("typescript");
function source(path, dependencies) {
  const compiledModule = { exports: {} };
  const js = ts.transpileModule(
    fs.readFileSync(new URL(path, import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  new Function("require", "module", "exports", js)(
    (name) => {
      if (!(name in dependencies))
        throw new Error("Unexpected dependency " + name);
      return dependencies[name];
    },
    compiledModule,
    compiledModule.exports,
  );
  return compiledModule.exports;
}
const policy = source("../src/lib/payment-policy.ts", {});
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
function fixture() {
  let row = {
      orderId: "ORD-1",
      userId: "user-1",
      total: 499,
      status: "pending",
      paymentStatus: "unpaid",
      history: [],
    },
    jobs = [];
  let tail = Promise.resolve();
  const Order = {
    db: {
      transaction(work) {
        const task = tail.then(async () => {
          const before = structuredClone(row),
            beforeJobs = structuredClone(jobs);
          try {
            await work({});
          } catch (error) {
            row = before;
            jobs = beforeJobs;
            throw error;
          }
        });
        tail = task.catch(() => {});
        return task;
      },
    },
    findOne() {
      const query = Promise.resolve(row);
      query.session = () =>
        Promise.resolve({
          ...row,
          history: [...row.history],
          async save() {
            const { save, ...data } = this;
            row = structuredClone(data);
            void save;
          },
        });
      query.orFail = () => query;
      return query;
    },
    async updateOne(filter, update) {
      if (filter.paymentStatus && filter.paymentStatus !== row.paymentStatus)
        return;
      Object.assign(row, update.$set);
      if (update.$push?.history) row.history.push(update.$push.history);
    },
  };
  let rejectMail = false;
  const payments = source("../src/lib/payments.ts", {
    "@/models/Order": { Order },
    "./stripe": {
      getStripe: () => {
        throw new Error("Unexpected external Stripe call");
      },
    },
    "./http": { HttpError },
    "./payment-policy": policy,
    "./outbox": {
      queueOrderEmail: async (orderId, type) => {
        if (rejectMail) throw new Error("Outbox write failed");
        jobs.push({ orderId, type });
      },
    },
  });
  const checkout = {
    id: "cs_1",
    metadata: { orderId: "ORD-1", userId: "user-1" },
    payment_status: "paid",
    amount_total: 49900,
    currency: "inr",
    payment_intent: "pi_1",
  };
  return {
    payments,
    checkout,
    get row() {
      return row;
    },
    get jobs() {
      return jobs;
    },
    setRow: (patch) => Object.assign(row, patch),
    failOutbox: () => {
      rejectMail = true;
    },
  };
}
test("parallel duplicate completions confirm and queue mail only once", async () => {
  const f = fixture();
  await Promise.all([
    f.payments.confirmPayment(f.checkout),
    f.payments.confirmPayment(f.checkout),
    f.payments.confirmPayment(f.checkout),
  ]);
  assert.equal(f.row.status, "confirmed");
  assert.equal(f.row.paymentStatus, "paid");
  assert.equal(f.row.history.length, 1);
  assert.deepEqual(f.jobs, [{ orderId: "ORD-1", type: "purchase" }]);
});
test("a mismatched paid session cannot mutate the order", async () => {
  const f = fixture();
  await assert.rejects(
    () => f.payments.confirmPayment({ ...f.checkout, amount_total: 1 }),
    /does not match/,
  );
  assert.equal(f.row.status, "pending");
  assert.equal(f.row.paymentStatus, "unpaid");
  assert.equal(f.jobs.length, 0);
});
test("a completed but unpaid session never fulfils an order", async () => {
  const f = fixture();
  await f.payments.confirmPayment({ ...f.checkout, payment_status: "unpaid" });
  assert.equal(f.row.status, "pending");
  assert.equal(f.jobs.length, 0);
});
test("failed outbox persistence rolls payment state back for a webhook retry", async () => {
  const f = fixture();
  f.failOutbox();
  await assert.rejects(
    () => f.payments.confirmPayment(f.checkout),
    /Outbox write failed/,
  );
  assert.equal(f.row.paymentStatus, "unpaid");
  assert.equal(f.row.status, "pending");
  assert.equal(f.jobs.length, 0);
});
test("replayed confirmation preserves shipped status", async () => {
  const f = fixture();
  f.setRow({ status: "shipped", paymentStatus: "paid" });
  await f.payments.confirmPayment(f.checkout);
  assert.equal(f.row.status, "shipped");
  assert.equal(f.jobs.length, 0);
});

test("full refund event is recorded once and a later pending event cannot reverse it", async () => {
  const f = fixture();
  f.setRow({
    paymentStatus: "paid",
    status: "cancelled",
    paymentIntentId: "pi_1",
  });
  const refund = {
    id: "re_1",
    payment_intent: "pi_1",
    status: "succeeded",
    amount: 49900,
  };
  await f.payments.recordRefund(refund);
  await f.payments.recordRefund(refund);
  await f.payments.recordRefund({ ...refund, status: "pending" });
  assert.equal(f.row.status, "refunded");
  assert.equal(f.row.paymentStatus, "refunded");
  assert.equal(f.row.refundStatus, "succeeded");
  assert.equal(f.row.history.length, 1);
});
test("pending refund remains paid until the provider confirms completion", async () => {
  const f = fixture();
  f.setRow({
    paymentStatus: "paid",
    status: "cancelled",
    paymentIntentId: "pi_1",
  });
  await f.payments.recordRefund({
    id: "re_1",
    payment_intent: "pi_1",
    status: "pending",
    amount: 49900,
  });
  assert.equal(f.row.paymentStatus, "paid");
  assert.equal(f.row.refundStatus, "pending");
  assert.equal(f.row.status, "cancelled");
});
test("dispatch status cannot be used to initiate a refund", async () => {
  const f = fixture();
  f.setRow({ paymentStatus: "paid", status: "shipped" });
  await assert.rejects(() => f.payments.refundOrder("ORD-1"), /not eligible/);
});

test("showcase mode refuses live Stripe keys and accepts test keys", () => {
  const previousKey = process.env.STRIPE_SECRET_KEY;
  const previousMode = process.env.DEMO_MODE;
  const client = source("../src/lib/stripe.ts", {
    stripe: { default: class StripeClient {} },
    "./http": { HttpError },
  });
  try {
    process.env.DEMO_MODE = "true";
    process.env.STRIPE_SECRET_KEY = "sk_live_fixture";
    assert.throws(() => client.getStripe(), /test-mode keys only/);
    process.env.STRIPE_SECRET_KEY = "sk_test_fixture";
    assert.doesNotThrow(() => client.getStripe());
  } finally {
    if (previousKey === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = previousKey;
    if (previousMode === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = previousMode;
  }
});
