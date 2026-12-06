import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "./helpers.js";
import { togglePin, compareTable, compareFields, MAX_PINS } from "../web/js/builder/compare.js";
import { label } from "../web/js/builder/messages.js";

test("pins toggle, and a fourth is refused", () => {
  let p = [];
  for (const v of ["a", "b", "c"]) p = togglePin(p, v).pins;
  assert.equal(p.length, MAX_PINS);
  assert.deepEqual(togglePin(p, "d"), { pins: p, full: true });
  assert.deepEqual(togglePin(p, "b"), { pins: ["a", "c"], full: false });
});

const entry = (key, price, fx) => ({ value: `weapons|${key}`, key, row: catalog.row(key), price, fx });

test("the table lines up cost, card fields, cost change and rules", () => {
  const t = compareTable([
    entry("melee-weapons/blade", "10 obols", { delta: 10, total: 110 }),
    entry("melee-weapons/improvised-weapon", "Free", { delta: 0, total: 100, reason: "too many hands" }),
  ], "en");
  assert.deepEqual(t.cols.map(c => c.name), ["Blade", "Improvised Weapon"]);
  const by = (l) => t.rows.find(r => r.label === l);
  assert.deepEqual(by("Cost").cells, ["10 obols", "Free"]);
  assert.equal(by("Cost change").cells[0], "+10 obols.");
  assert.equal(by("Cost change").cells[1], "No change in cost.");
  assert.match(by("Rules").cells[1], /Breaks a rule: too many hands/);
  assert.deepEqual(by("Rules").breaks, [false, true]);
  // special is a dash on the improvised weapon only: the row stays
  assert.equal(by("Special").cells[1], "—");
});

test("fields no pinned row has are left out; Spanish follows the language", () => {
  const t = compareTable([{ value: "spells|spells/summon", key: "spells/summon", row: catalog.row("spells/summon"), price: "Gratis", fx: null }], "es");
  const labels = t.rows.map(r => r.label);
  assert.ok(labels.includes("Escuela") && labels.includes("Canalización"));
  assert.ok(!labels.includes("Manos"));
  assert.deepEqual(compareFields("spells/summon").slice(0, 2), ["school", "ap"]);
});

test("every compare label exists in Spanish", () => {
  for (const k of ["pin", "unpin", "pinMax", "compareBtn", "compareTitle", "compareBack", "compareUse", "compareScroll", "cmpCost", "cmpChange", "cmpStatus"]) {
    assert.notEqual(label(k, "es"), k);
  }
});
