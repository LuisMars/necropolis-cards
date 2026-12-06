import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, EXAMPLE_LINK } from "./helpers.js";
import { decodeLink } from "../web/js/builder/codec.js";
import { newModel } from "../web/js/builder/gathering.js";
import {
  startCampaign, startAfterBattle, applyVictoryRewards, applyMalady, buyUpgrade, buyGear,
  completeAmbition, undoAmbition, giveTreasure, greaterOwed, addBattle, removeBattle, record,
  setBattleResult, tombRobber,
} from "../web/js/builder/campaign.js";
import { addEntries } from "../web/js/builder/ledger.js";
import { evaluate } from "../web/js/builder/rules.js";
import { slotsOf } from "../web/js/builder-play.js";

function campaign() {
  const { gathering: g } = decodeLink(EXAMPLE_LINK, catalog);
  g.models.splice(3, 2);
  startCampaign(g, catalog, { alreadyBuilt: true });
  g.treasury = 200;
  return g;
}

test("Forgotten Forge discounts weapons and armour, not thrown weapons (p.41, p.71)", () => {
  const g = campaign();
  buyUpgrade(g, "lair-upgrades/forgotten-forge", catalog);
  const uid = g.models[1].uid;
  assert.equal(buyGear(g, catalog, uid, "equipment", "thrown-weapons/wardart"), 5);
  const gw = "melee-weapons/great-weapon";
  assert.ok(buyGear(g, catalog, uid, "weapons", gw) < catalog.row(gw).obols);
});

test("a typed malady die outside 1-10 is refused, not clamped", () => {
  for (const bad of ["", 0, 11, "4.5"]) {
    const g = campaign();
    startAfterBattle(g, { leaderShattered: true });
    assert.throws(() => applyMalady(g, catalog, bad), (e) => e.code === "invalidDie", String(bad));
    assert.equal(g.campaign.afterBattle.done.maladies, undefined);
  }
});

test("undoing an ambition after its greater treasure was taken never leaves owed below 0", () => {
  const g = campaign();
  const all = catalog.bundle.categories.ambitions.rows.map(r => `ambitions/${r.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`);
  for (let n = 0; n < 5; n++) {
    g.ambitions.active = [all[n]];
    g.ambitions.progress[all[n]] = 1;
    completeAmbition(g, all[n], catalog, { uid: g.models[0].uid, spell: "spells/summon" });
  }
  assert.equal(greaterOwed(g), 1);
  giveTreasure(g, "greater-treasures/x", null, { greaterClaim: true });
  assert.equal(greaterOwed(g), 0);
  undoAmbition(g, g.ambitions.log.at(-1).id, catalog);
  assert.equal(greaterOwed(g), 0);
});

test("Frail absorbed by the minimum of 10 costs nothing against later gains", () => {
  const g = campaign();
  const m = g.models[0];
  const base = evaluate(g, catalog).models[0].stats.hp;
  for (let i = 0; i < base - 10 + 3; i++) addEntries(m, { hp: -1 }, { type: "malady", key: "frail" });
  assert.equal(evaluate(g, catalog).models[0].stats.hp, 10);
  for (let i = 0; i < 6; i++) addEntries(m, { hp: 1 }, { type: "malady", key: "perfect" });
  assert.equal(evaluate(g, catalog).models[0].stats.hp, 16);
});

test("a Revenant at the mana and spell cap is told the extra is lost", () => {
  const g = campaign();
  g.models.length = 0;
  g.models.push(newModel(g, { profile: "leaders/revenant", affinity: "bone", mana: { bone: 4 } }));
  addEntries(g.models[0], { mana: 3, spells: 4 }, { type: "ambition", key: "x" });
  const w = evaluate(g, catalog).models[0].warnings.filter(x => x.code === "stat-capped");
  assert.equal(w.length, 2);
});

test("the Desperate Rabble is three Play models", () => {
  assert.equal(slotsOf({ uid: "r", profile: "sellswords/desperate-rabble" }).length, 3);
  assert.deepEqual(slotsOf({ uid: "m", profile: "minions/x" }), ["m"]);
});

test("changing Win to Loss after Apply takes the rewards back so they can be applied again", () => {
  const g = campaign();
  startAfterBattle(g, { result: "win" });
  const before = g.treasury;
  applyVictoryRewards(g, catalog, [3, 4]);
  assert.equal(g.treasury, before + 30 + 7);
  assert.equal(setBattleResult(g, catalog, "loss"), true);
  assert.equal(g.treasury, before);
  assert.equal(g.campaign.afterBattle.treasuresLeft, 0);
  applyVictoryRewards(g, catalog, [3, 4]);
  assert.equal(g.treasury, before + 20 + 7);
});

test("removing a log entry keeps its transactions in the pending list", () => {
  const g = campaign();
  record(g, "buy", { item: "x", obols: -5 });
  addBattle(g, { result: "win", obols: 10 }, catalog);
  assert.equal(g.campaign.transactions.length, 0);
  removeBattle(g, 0);
  assert.equal(g.campaign.transactions.length, 1);
  assert.equal(g.campaign.transactions[0].obols, -5);
});

test("Tomb Robber: the minor treasure is rolled first, then the 30 obols are paid (English p.72)", () => {
  const g = campaign();
  const before = g.treasury;
  assert.equal(tombRobber(g, catalog, "minor-treasures/mana-bottle", { pay: true }), true);
  assert.equal(g.treasury, before - 30);
  assert.ok(g.stash.includes("minor-treasures/mana-bottle"));
});
