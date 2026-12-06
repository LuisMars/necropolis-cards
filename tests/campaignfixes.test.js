import { test } from "node:test";
import assert from "node:assert/strict";
import { bundle, catalog, EXAMPLE_LINK } from "./helpers.js";
import { decodeLink } from "../web/js/builder/codec.js";
import { toAppJson } from "../web/js/builder/appjson.js";
import { startCampaign, retype, retypeCharge, hireSellsword, addBattle } from "../web/js/builder/campaign.js";
import { normName } from "../web/js/matching.js";

// Same DOM-less setup as specials.test.js: warband.js only touches the DOM inside functions.
globalThis.document ??= { getElementById: () => null };
const { state } = await import("../web/js/state.js");
const { buildRoster, campaignSections } = await import("../web/js/warband.js");
state.bundle = bundle;
state.index = {};
for (const [key, cat] of Object.entries(bundle.categories)) {
  for (const row of cat.rows || []) {
    const n = normName(row.name);
    if (n) (state.index[n] ||= []).push({ key, row });
  }
}

const example = () => decodeLink(EXAMPLE_LINK, catalog).gathering;
const HUSK = "minions/corpse-husk";
const HORROR = "minions/gigantic-horror";
const price = (k) => Number(catalog.row(k).obols);

test("M9: changing type after the start charges the difference to the treasury and logs it", () => {
  const g = example();
  startCampaign(g, catalog);
  const m = g.models.find(x => x.profile.startsWith("minions/"));
  m.profile = HUSK;
  const before = g.treasury;
  const cost = retype(g, catalog, m.uid, HORROR);
  assert.equal(cost, price(HORROR) - price(HUSK));
  assert.ok(cost > 0);
  assert.equal(g.treasury, before - cost);
  assert.deepEqual(g.campaign.transactions.at(-1), { type: "retype", item: HORROR, uid: m.uid, obols: -cost });
});

test("M9: a cheaper type costs nothing and refunds nothing", () => {
  assert.equal(retypeCharge(catalog, HORROR, HUSK), 0);
});

test("M15: in a campaign the roster compares fielded models only", () => {
  const g = example();
  startCampaign(g, catalog);
  hireSellsword(g, "sellswords/desperate-rabble", catalog, { free: true });
  g.models.find(m => m.profile.startsWith("minions/")).status = "reserve";
  const json = toAppJson(g, catalog);
  assert.ok(Number.isFinite(json.fielded));
  state.warband = json; state.lang = "en";
  const r = buildRoster();
  assert.equal(r.counted, json.fielded);
  assert.ok(r.counted < r.total, "reserve and sellsword value are left out");
});

test("M15: before the campaign nothing changes (no fielded figure, no campaign block)", () => {
  const json = toAppJson(example(), catalog);
  assert.equal(json.fielded, undefined);
  assert.equal(json.builder?.campaign, undefined);
  state.warband = json; state.lang = "en";
  const r = buildRoster();
  assert.equal(r.campaign, null);
  assert.equal(r.counted, r.total);
});

test("print: a started campaign exports its treasury, lair, ambitions and battle log", () => {
  const g = example();
  startCampaign(g, catalog);
  g.lair.name = "Bone Hall";
  g.ambitions.active = ["ambitions/build-a-sanctuary"];
  addBattle(g, { result: "win", obols: 30, mission: "Raid", notes: "A long note ".repeat(30) }, catalog);
  const c = toAppJson(g, catalog).builder.campaign;
  assert.equal(c.treasury, g.treasury);
  assert.equal(c.lair.name, "Bone Hall");
  assert.equal(c.ambitions.active.length, 1);
  assert.equal(c.log.length, 1);
  const en = campaignSections(c, "en");
  assert.match(en.facts[0].name, /^Treasury: -?\d+ obols$/);
  assert.ok(en.log[0].body.includes("A long note ".repeat(30).trim()), "notes are printed whole");
  const es = campaignSections(c, "es");
  assert.match(es.facts[0].name, /^Tesorería/);
  assert.match(es.log[0].name, /Victoria/);
  state.warband = toAppJson(g, catalog);
  assert.equal(buildRoster().campaign.treasury, g.treasury);
});

test("M17: a hand edit of the treasury is logged old to new, blank keeps the value, undo restores it", async () => {
  const { setTreasury } = await import("../web/js/builder/campaign.js");
  const { pushUndo, popUndo } = await import("../web/js/builder/undo.js");
  const g = example();
  startCampaign(g, catalog);
  g.treasury = 40;
  const before = structuredClone(g);
  const n = g.campaign.transactions.length;
  setTreasury(g, "");
  assert.equal(g.treasury, 40);
  assert.equal(g.campaign.transactions.length, n);
  pushUndo("m17", before, undefined);
  setTreasury(g, "55");
  assert.equal(g.treasury, 55);
  const t = g.campaign.transactions.at(-1);
  assert.deepEqual([t.type, t.obols, t.note], ["manual", 15, "40 → 55"]);
  const back = popUndo("m17", undefined);
  assert.equal(back.treasury, 40);
  assert.equal(back.campaign.transactions.length, n);
});
