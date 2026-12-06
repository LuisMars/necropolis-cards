import { test } from "node:test";
import assert from "node:assert/strict";
import { isSwipeDown } from "../web/js/swipe.js";
import { label } from "../web/js/builder/messages.js";

test("a swipe down is long enough and more down than sideways", () => {
  assert.equal(isSwipeDown(100, 100, 110, 200), true);
  assert.equal(isSwipeDown(100, 100, 100, 130), false);   // too short
  assert.equal(isSwipeDown(100, 100, 220, 180), false);   // mostly sideways
  assert.equal(isSwipeDown(100, 200, 100, 100), false);   // upward
});

test("first-visit strings exist in both languages", () => {
  for (const k of ["startGathering", "pickCovenantFirst"]) {
    assert.notEqual(label(k, "en"), label(k, "es"));
    assert.ok(label(k, "en") && label(k, "es"));
  }
});
