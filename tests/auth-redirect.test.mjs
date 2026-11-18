import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const compiled = { exports: {} };
const code = ts.transpileModule(
  fs.readFileSync(
    new URL("../src/lib/auth-redirect.ts", import.meta.url),
    "utf8",
  ),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } },
).outputText;
new Function("exports", code)(compiled.exports);
const { getAuthRedirect } = compiled.exports;
const origin = "https://metamart.example";

test("authentication preserves local destinations, queries and fragments", () => {
  for (const target of [
    "/checkout",
    "/orders?filter=recent#latest",
    "/shop?q=desk%20lamp",
  ]) {
    assert.equal(getAuthRedirect(target, origin), target);
    assert.equal(getAuthRedirect(`${origin}${target}`, origin), target);
  }
});

test("authentication rejects external redirects and sign-in loops", () => {
  for (const target of [
    undefined,
    "",
    "https://evil.example/checkout",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "/login",
    "/register?redirect_url=/login",
    "/sso-callback",
    "/login/verify",
    "/shop\n",
    "https://metamart.example.evil.example",
    "/checkout\t",
  ]) {
    assert.equal(getAuthRedirect(target, origin), "/shop", String(target));
  }
});
