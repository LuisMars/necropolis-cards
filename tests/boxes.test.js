import { test } from "node:test";
import assert from "node:assert/strict";
globalThis.document ??= { getElementById: () => null };
const store = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } };
const { boxesRow, poolBoxes, boxesOn, setBoxesOn } = await import("../web/js/warband.js");
const count = h => (h.match(/class="wb-box"/g) || []).length;

test("tracking boxes are off by default and per device", () => {
  assert.equal(boxesOn(), false);
  setBoxesOn(true);
  assert.equal(boxesOn(), true);
  setBoxesOn(false);
});
test("one box per HP point", () => {
  assert.equal(count(boxesRow("HP", 12)), 12);
  assert.equal(boxesRow("HP", 0), "");
  assert.equal(count(boxesRow("HP", 500)), 40);
});
test("one row per mana type, a box per die", () => {
  const h = poolBoxes({ bone: 2, blood: 3, plasm: 0 }, "en");
  assert.equal(count(h), 5);
  assert.equal((h.match(/wb-boxes"/g) || []).length, 2);
  assert.equal(poolBoxes(null, "en"), "");
});
