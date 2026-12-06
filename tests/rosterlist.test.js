import { test } from "node:test";
import assert from "node:assert/strict";
import { compactRows, compactHtml, fitFontPt } from "../web/js/rosterlist.js";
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
