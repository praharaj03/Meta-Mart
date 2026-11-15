import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const compiled = require("typescript").transpileModule(
  fs.readFileSync(
    new URL("../src/lib/query-cache.ts", import.meta.url),
    "utf8",
  ),
  { compilerOptions: { module: require("typescript").ModuleKind.CommonJS } },
).outputText;
const compiledModule = { exports: {} };
new Function("module", "exports", compiled)(
  compiledModule,
  compiledModule.exports,
);
const { createQueryCache } = compiledModule.exports;

test("concurrent catalogue consumers share a request and reuse fresh results", async () => {
  let calls = 0,
    resolve;
  const cache = createQueryCache(() => {
    calls++;
    return new Promise((done) => {
      resolve = done;
    });
  });
  const first = cache.load("category=Home");
  const second = cache.load("category=Home");
  assert.equal(first, second);
  resolve({ total: 2 });
  assert.deepEqual(await first, { total: 2 });
  assert.deepEqual(await cache.load("category=Home"), { total: 2 });
  assert.equal(calls, 1);
});

test("expiry refreshes results and cached queries never mix", async () => {
  let clock = 0,
    calls = 0;
  const cache = createQueryCache(async (key) => ({ key, call: ++calls }), {
    ttl: 15,
    now: () => clock,
  });
  await cache.load("q=lamp");
  await cache.load("q=phone");
  assert.equal(cache.peek("q=lamp").key, "q=lamp");
  clock = 15;
  assert.equal(cache.peek("q=lamp"), undefined);
  assert.equal((await cache.load("q=lamp")).call, 3);
});

test("failed requests can be retried and the cache has a fixed size", async () => {
  let fail = true;
  const cache = createQueryCache(
    async (key) => {
      if (fail) throw new Error("Temporary failure");
      return key;
    },
    { maxEntries: 2 },
  );
  await assert.rejects(cache.load("a"), /Temporary failure/);
  fail = false;
  assert.equal(await cache.load("a"), "a");
  await cache.load("b");
  await cache.load("c");
  assert.equal(cache.peek("a"), undefined);
  assert.equal(cache.peek("b"), "b");
  assert.equal(cache.peek("c"), "c");
});
