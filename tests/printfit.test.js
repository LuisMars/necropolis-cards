import { test } from "node:test";
import assert from "node:assert/strict";
import { fitScale } from "../web/js/printfit.js";

test("already fits: scale stays 1", () => assert.equal(fitScale(() => true), 1));
test("shrinks in steps until it fits", () => {
  // block height is 300 mm at scale 1; body is 268
  assert.equal(fitScale(s => 300 * s <= 268), 0.88);
});
test("never goes below the floor", () => assert.equal(fitScale(() => false, { floor: 0.7 }), 0.7));
