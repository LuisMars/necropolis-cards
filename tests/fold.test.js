import { test } from "node:test";
import assert from "node:assert/strict";

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
const { isFolded, setFolded, openOnly } = await import("../web/js/builder-fold.js");

test("a model card starts folded; its lists start open", () => {
  assert.equal(isFolded("m1", "model"), true);
  assert.equal(isFolded("m1", "traits"), false);
});

test("opening one model folds the others", () => {
  openOnly("m1", ["m1", "m2", "m3"]);
  assert.deepEqual(["m1", "m2", "m3"].map(u => isFolded(u, "model")), [false, true, true]);
  openOnly("m2", ["m1", "m2", "m3"]);
  assert.deepEqual(["m1", "m2", "m3"].map(u => isFolded(u, "model")), [true, false, true]);
});

test("a list fold is kept apart from the card's", () => {
  setFolded("m2", "traits", true);
  assert.equal(isFolded("m2", "traits"), true);
  assert.equal(isFolded("m2", "model"), false);
  setFolded("m2", "traits", false);
  assert.equal(isFolded("m2", "traits"), false);
});

test("an old stored 'model' entry (folded) stays folded", () => {
  mem.set("necropolis-builder-fold-v1", JSON.stringify({ old: ["model", "armour"] }));
  // a fresh module instance reads the stored state
  return import("../web/js/builder-fold.js?fresh").then((f) => {
    assert.equal(f.isFolded("old", "model"), true);
    assert.equal(f.isFolded("old", "armour"), true);
  });
});
