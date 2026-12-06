import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, bundle } from "./helpers.js";
import { ruleLines, openKey, playItems } from "../web/js/builder/rulehelp.js";
import { label } from "../web/js/builder/messages.js";

const L = (k) => label(k, "en");

test("a weapon unfolds its numbers and special rule", () => {
  const row = catalog.row("thrown-weapons/wardart");
  const lines = ruleLines(row, "en", L);
  assert.match(lines[0], /^Range 6 · Attacks 1 · Damage 1 \/ 4$/);
  assert.ok(lines.length >= 2 && /once/i.test(lines[1]));
});

test("a plain weapon has numbers only; dashes are dropped", () => {
  const lines = ruleLines(catalog.row("melee-weapons/improvised-weapon"), "en", L);
  assert.equal(lines.length, 1);
});

test("traits, spells and equipment unfold their effect, in Spanish too", () => {
  for (const key of ["spells/summon", "wretched-undead-traits/acolyte", "miscellaneous-equipment/rope-and-hook"]) {
    const row = catalog.row(key);
    assert.ok(ruleLines(row, "en", L).length, key);
    assert.equal(ruleLines(row, "es", L).join(" "), String(row.effect_es).split(/\n+/).map(s => s.trim()).filter(Boolean).join(" "));
  }
});

test("armour shows its tag", () => {
  assert.equal(ruleLines(catalog.row("armours/light-armour"), "en", L)[0], "Armour 1");
  assert.equal(ruleLines(catalog.row("armours/light-armour"), "es", L)[0], "Armadura 1");
});

test("no row, no lines; the open key survives reordering", () => {
  assert.deepEqual(ruleLines(null, "en", L), []);
  assert.equal(openKey("m1", "weapons", "x"), "m1|weapons|x");
});

test("the rule toggle labels exist in both languages", () => {
  for (const k of ["showRule", "hideRule", "range", "attacks", "damage"]) {
    assert.ok(label(k, "es") && label(k, "es") !== label(k, "en"), k);
  }
});

test("Play chips include the treasures a model carries, and they unfold", () => {
  const items = playItems({ traits: ["t"], weapons: ["w"], treasures: ["minor-treasures/blade-oil"] });
  assert.deepEqual(items, ["t", "w", "minor-treasures/blade-oil"]);
  assert.ok(ruleLines(catalog.row("minor-treasures/blade-oil"), "en", L).length);
});

import { headLine, damageTerm, STAT_TERMS } from "../web/js/builder/rulehelp.js";

test("head line names the item, its kind and cost, in both languages", () => {
  const row = catalog.row("thrown-weapons/wardart");
  assert.match(headLine(row, "thrown-weapons/wardart", "en", L), /^.+ · Thrown Weapons, \d+ obols$/);
  assert.match(headLine(row, "thrown-weapons/wardart", "es", (k) => label(k, "es")), /Armas arrojadizas, \d+ óbolos$/);
  assert.equal(headLine(null, "x/y", "en", L), "");
});

test("the damage box names both numbers; no box without two numbers", () => {
  const t = damageTerm(catalog.row("thrown-weapons/wardart"), L);
  assert.match(t, /glance deals 1, a hit deals 4/);
  assert.match(damageTerm(catalog.row("thrown-weapons/wardart"), (k) => label(k, "es")), /roce causa 1, un impacto causa 4/);
  assert.equal(damageTerm({ damage: "—" }, L), "");
});

test("every stat has a term text in English and Spanish, with a page", () => {
  for (const k of STAT_TERMS) {
    const id = "term" + k[0].toUpperCase() + k.slice(1);
    for (const lg of ["en", "es"]) assert.match(label(id, lg), /\(p\.\d+\)\.$/, `${id} ${lg}`);
  }
});
