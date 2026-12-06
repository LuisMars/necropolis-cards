import { test } from "node:test";
import assert from "node:assert/strict";
import { compactRows, compactHtml, fitFontPt, rulesSummary } from "../web/js/rosterlist.js";
import { t } from "../web/js/i18n.js";
import { label } from "../web/js/builder/messages.js";

const member = (i, gear = 1) => ({
  header: `Model <${i}>`, typeName: "Skeletal Husk", keywords: ["Husk"], total: 40 + i,
  stats: { ap: 3, m: 6, viol: 4, rngd: 0, hp: 5 }, mana: i === 0 ? 4 : null,
  weapons: Array.from({ length: gear }, (_, k) => ({ name: `Blade ${k}` })),
  armour: [], equipment: [], spells: [], traits: [{ name: "Tough" }], special: [],
});
const roster = (n, gear) => ({ covenant: { name: "Cairn-born" }, members: Array.from({ length: n }, (_, i) => member(i, gear)), total: 400, budget: 350 });
const tr = (lang) => (k) => t(k, lang);

test("a row per model with stats, gear and no cut text", () => {
  const rows = compactRows(roster(2), tr("en"));
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0].stats.map(s => s[1]), ["3", "6", "4+", "—", "5", "4"]);
  assert.equal(rows[1].stats.length, 5);
  assert.deepEqual(rows[0].gear.map(g => g.label), ["WEAPONS", "TRAITS"]);
});

test("html escapes names, wraps in a table and speaks Spanish", () => {
  const h = compactHtml(roster(1), tr("es"));
  assert.match(h, /Model &lt;0&gt;/);
  assert.match(h, /<table class="cl-table">/);
  assert.match(h, /MINIATURA/);
  assert.match(h, /excedido 50/);
  assert.ok(!h.includes("…"));
});

test("type size shrinks for a big roster and stays in range", () => {
  const small = fitFontPt(compactRows(roster(3), tr("en")));
  const big = fitFontPt(compactRows(roster(10, 4), tr("en")));
  assert.ok(small >= big);
  assert.ok(big >= 6 && small <= 9);
  assert.equal(fitFontPt(compactRows(roster(60, 6), tr("en"))), 6);
});

test("the List switch has both languages", () => {
  assert.equal(label("rosterList", "es"), "Resumen");
});

test("weapons, spells and armour carry their numbers; long lines wrap, never cut", () => {
  const r = roster(1);
  r.members[0].weapons = [{ name: "Long Sword", facts: [{ g: "diamond", v: "3" }, { v: "1/3" }, { v: '1"' }] }];
  r.members[0].spells = [{ name: "Fulminate", facts: [{ g: "bolt", v: "2" }, { k: "channelAbbr", v: "4" }] }];
  r.members[0].armour = [{ name: "Shield", facts: [{ g: "shield", v: "1" }] }];
  const row = compactRows(r, tr("es"))[0];
  assert.equal(row.gear.find(g => g.label === "HECHIZOS").items[0].facts[1].k, "Canalización");
  const h = compactHtml(r, tr("en"));
  assert.match(h, /Long Sword <span class="cl-f"><svg[^>]*>.*?<\/svg>3 · 1\/3 · 1&quot;/);
  assert.match(h, /<em>CH<\/em> 4/);
  assert.ok(!h.includes("…") && !h.includes("ellipsis"));
});

test("rules summary lists each rule and trait once, A to Z, and prints the legality line", () => {
  const r = roster(2);
  r.members[0].special = [{ name: "Caster", effect: "Casts." }];
  r.members[1].special = [{ name: "caster", effect: "Casts." }, { name: "Brutal", effect: "Hits hard." }];
  r.members[0].traits = [{ name: "Tough", body: "Hard." }];
  assert.deepEqual(rulesSummary(r).map(x => x.name), ["Brutal", "Caster", "Tough"]);
  assert.equal((compactHtml(r, tr("en")).match(/<dt>Caster/g) || []).length, 1);
  assert.ok(!compactHtml(r, tr("en")).includes("Not a legal"));
  r.problems = 2;
  assert.match(compactHtml(r, tr("en")), /Not a legal gathering \(2 problems\)/);
  r.problems = 1;
  assert.match(compactHtml(r, tr("es")), /Séquito no válido \(1 problema\)/);
});

test("cost against the limit counts the fielded models only", () => {
  const r = roster(2); r.total = 400; r.counted = 280; r.budget = 270;
  assert.match(compactHtml(r, tr("en")), /over the limit 10/);
});

test("the fit still holds with the rules summary", () => {
  const r = roster(10, 3);
  r.members.forEach(m => { m.special = [{ name: "Rule " + m.header, effect: "x".repeat(200) }]; });
  const pt = fitFontPt(compactRows(r, tr("en")), { rules: rulesSummary(r) });
  assert.ok(pt >= 6 && pt <= 9);
});
