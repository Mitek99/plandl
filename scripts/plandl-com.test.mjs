// node --test scripts/plandl-com.test.mjs — the base58 test vectors plandl.com's ids are defined by.
import assert from "node:assert/strict";
import { test } from "node:test";
import { base58, planId } from "./plandl-com.mjs";

test("base58 matches plandl.com's test vectors", () => {
  assert.equal(base58(Buffer.from("Hello World!", "utf8")), "2NEpo7TZRRrLZSi2U");
  assert.equal(base58(Uint8Array.from([0, 0, 1])), "112");
  assert.equal(base58(new Uint8Array()), "");
});

test("a plan id is base58 of the SHA-256 of its bytes", () => {
  const id = planId(Buffer.from("VERSION 1.0\n", "utf8"));
  assert.match(id, /^[1-9A-HJ-NP-Za-km-z]{43,44}$/);
});
