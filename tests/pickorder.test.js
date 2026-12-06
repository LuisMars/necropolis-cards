import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { splitByRule, effectLine } from "../web/js/builder/pick-order.js";
import { label } from "../web/js/builder/messages.js";

test("rows that break no rule come first, each side in its own order", () => {
  const why = new Map([["a", "x"], ["c", "y"]]);
  const { legal, breaking } = splitByRule(["a", "b", "c", "d"], (v) => v, why);
  assert.deepEqual(legal, ["b", "d"]);
  assert.deepEqual(breaking, ["a", "c"]);
});

test("the effect line gives the cost change, the total and the rule it breaks", () => {
  assert.equal(effectLine({ delta: 20, total: 120, reason: "" }),
    "+20 obols. Total 120. Breaks no rule.");
  assert.equal(effectLine({ delta: -5, total: 95, reason: "Only one suit of armour." }),
    "-5 obols. Total 95. Breaks a rule: Only one suit of armour.");
  assert.equal(effectLine({ delta: 0, total: 100, reason: "" }),
    "No change in cost. Total 100. Breaks no rule.");
  assert.equal(effectLine(undefined), "");
});

test("the effect line is in Spanish too", () => {
  assert.equal(effectLine({ delta: 20, total: 120, reason: "" }, "es"),
    "+20 óbolos. Total 120. No rompe ninguna regla.");
  assert.match(effectLine({ delta: 0, total: 1, reason: "r" }, "es"), /Rompe una regla: r/);
});

test("the picker's new strings exist in both languages", () => {
  for (const k of ["breaksRuleHead", "effectPlus", "effectMinus", "effectNoCost", "effectTotal", "effectBreaks", "effectLegal"]) {
    for (const lang of ["en", "es"]) assert.ok(label(k, lang) && label(k, lang) !== k, `${k} ${lang}`);
  }
});

test("the picker groups legal rows first and shows the effect line", () => {
  const src = readFileSync(new URL("../web/js/builder-picker.js", import.meta.url), "utf8");
  assert.match(src, /splitByRule\(/);
  assert.match(src, /bd-picker-effect/);
  assert.match(src, /breaksRuleHead/);
});
