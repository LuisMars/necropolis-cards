import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, EXAMPLE_LINK } from "./helpers.js";
import { decodeLink } from "../web/js/builder/codec.js";
import { evaluate } from "../web/js/builder/rules.js";
import { pushUndo, popUndo } from "../web/js/builder/undo.js";
import {
  startCampaign, buyUpgrade, refundUpgrade, tickAmbition, completeAmbition, greaterOwed,
  rollTreasure, treasureTable, giveTreasure, moveTreasure, hireSellsword, buyGear, carriedBy, dismissModel, canBuyGear, freeSellsword,
  addBattle, removeBattle, rewardTargets, undoAmbition, completedCount,
} from "../web/js/builder/campaign.js";

const codes = (g) => evaluate(g, catalog).warnings.map(w => w.code).sort();
/** The example gathering, fixed up to be legal: mana split, 2 Skeletal Husks dropped (345 → 185). */
function example() {
  const { gathering: g } = decodeLink(EXAMPLE_LINK, catalog);
  g.models[0].mana = { bone: 4 };
  g.models.splice(3, 2);
  return g;
}
/** A fixed die: returns `values` in turn as d(sides) results. */
const dice = (...values) => { let i = 0; return () => (values[i++ % values.length] - 0.5) / 10; };

test("starting the campaign turns the leftover budget into the treasury", () => {
  const g = example();
  assert.equal(evaluate(g, catalog).total, 185);
  assert.equal(startCampaign(g, catalog), 115);
  const ev = evaluate(g, catalog);
  assert.equal(ev.budget, null);                 // no more build budget
  assert.deepEqual(ev.warnings, []);
});

test("a band that was already built starts with a treasury of 0", () => {
  const { gathering: g } = decodeLink(EXAMPLE_LINK, catalog);   // 345 obols
  g.models[0].mana = { bone: 4 };
  assert.deepEqual(codes(g), ["over-budget"]);                   // first build: 300
  startCampaign(g, catalog, { alreadyBuilt: true });
  assert.equal(g.treasury, 0);
  assert.deepEqual(codes(g), []);                                // 345 fits the 350 limit
});

test("lair upgrades cost 50 once, and change the gathering", () => {
  const g = example();
  startCampaign(g, catalog);
  assert.ok(buyUpgrade(g, "lair-upgrades/bell-tower", catalog));
  assert.ok(!buyUpgrade(g, "lair-upgrades/bell-tower", catalog));   // once only
  buyUpgrade(g, "lair-upgrades/arcane-library", catalog);
  buyUpgrade(g, "lair-upgrades/gloomy-hall", catalog);
  assert.equal(g.treasury, 115 - 150);
  const ev = evaluate(g, catalog);
  assert.equal(ev.deploymentLimit, 400);
  assert.equal(ev.models[0].spellsAllowed, 6);   // + Arcane Library
  assert.deepEqual(codes(g), ["spell-count", "treasury-negative"]);
  refundUpgrade(g, "lair-upgrades/gloomy-hall", catalog);
  assert.equal(g.treasury, 15);
});

test("the deployment limit stops at 500", () => {
  const g = example();
  g.deploymentLimit = 450;
  buyUpgrade(g, "lair-upgrades/bell-tower", catalog);
  buyUpgrade(g, "lair-upgrades/dusty-crypts", catalog);
  const ev = evaluate(g, catalog);
  assert.equal(ev.deploymentLimit, 500);
  assert.ok(ev.warnings.some(w => w.code === "deployment-cap"));
});

test("ambitions: progress, rewards, and a greater treasure every 5", () => {
  const g = example();
  startCampaign(g, catalog);
  assert.ok(!tickAmbition(g, "ambitions/rain-iron-sleet", catalog));
  assert.ok(tickAmbition(g, "ambitions/rain-iron-sleet", catalog));          // goal 2
  const husk = g.models[2];
  completeAmbition(g, "ambitions/rain-iron-sleet", catalog, husk.uid);
  assert.equal(evaluate(g, catalog).models[2].stats.ranged, 6);              // 7+ → 6+
  assert.equal(g.ambitions.progress["ambitions/rain-iron-sleet"], 0);

  completeAmbition(g, "ambitions/test-the-limits-of-undeath", catalog);
  assert.deepEqual(evaluate(g, catalog).models.map(m => m.stats.hp), [16, 7, 13, 7]);
  completeAmbition(g, "ambitions/commune-with-the-truth", catalog);
  assert.equal(evaluate(g, catalog).models[0].mana, 5);
  completeAmbition(g, "ambitions/build-a-sanctuary", catalog);
  assert.equal(evaluate(g, catalog).deploymentLimit, 400);
  assert.equal(greaterOwed(g), 0);
  const r = completeAmbition(g, "ambitions/scour-the-lands", catalog);
  assert.equal(r.treasure, "minor");
  assert.ok(r.ambition);                                                       // so undo can take it back
  assert.equal(greaterOwed(g), 1);
  giveTreasure(g, "greater-treasures/cinder-ash-bolts", null, { greaterClaim: true });
  assert.equal(greaterOwed(g), 0);
});

test("a familiar's reward only goes to a familiar", () => {
  const g = example();
  assert.deepEqual(rewardTargets(g, catalog, "ambitions/a-favoured-familiar").map(m => m.profile), ["minions/familiar"]);
  assert.throws(() => completeAmbition(g, "ambitions/a-favoured-familiar", catalog, g.models[2].uid));
  completeAmbition(g, "ambitions/a-favoured-familiar", catalog, g.models[1].uid);
  assert.deepEqual(evaluate(g, catalog).models[1].stats, { ap: 2, move: 4, violence: 8, ranged: null, hp: 7 });
});

test("improvements past the rulebook's limits warn", () => {
  const g = example();
  g.models[2].improvements = { violence: 3, ap: 1 };
  assert.deepEqual(codes(g), ["improvement-cap"]);
});

test("treasures: rolls, carrying limits, moving", () => {
  assert.equal(treasureTable(catalog, "minor").length, 10);
  const [minor] = rollTreasure(catalog, "minor", dice(3));
  assert.equal(minor, treasureTable(catalog, "minor")[2]);
  assert.equal(rollTreasure(catalog, "greater", dice(1, 10)).length, 2);

  const g = example();
  const t = treasureTable(catalog, "minor");
  for (const k of t.slice(0, 3)) giveTreasure(g, k, g.models[2].uid);       // husk: 2 minor
  giveTreasure(g, t[0], g.models[1].uid);                                    // familiar: Beast, none
  assert.deepEqual(codes(g), ["too-many-treasures", "too-many-treasures"]);
  moveTreasure(g, g.models[2].uid, 2, null);
  moveTreasure(g, g.models[1].uid, 0, g.models[0].uid);
  assert.deepEqual(codes(g), []);
  assert.equal(g.stash.length, 1);
  // potions count as minor treasures
  giveTreasure(g, "potions/mana-bottle", g.models[2].uid);
  assert.deepEqual(codes(g), ["too-many-treasures"]);
});

test("sellswords: roster cost, the free Rabble, outside the deployment limit", () => {
  const g = example();
  startCampaign(g, catalog);
  assert.ok(!freeSellsword(g));
  g.campaign.opponentHigher = true;                    // opponent's limit 100+ higher (p.74)
  assert.ok(freeSellsword(g));
  const rabble = hireSellsword(g, "sellswords/desperate-rabble", catalog, { free: true });
  assert.equal(g.treasury, 115);
  assert.ok(g.campaign.freeRabbleUsed);
  hireSellsword(g, "sellswords/blightblade-beast-hunter", catalog);
  assert.equal(g.treasury, 85);
  rabble.affinity = "bone";
  g.models.at(-1).affinity = "bone";
  rabble.status = "active";
  const ev = evaluate(g, catalog);
  assert.equal(ev.fielded, 185);                       // sellswords don't count
  assert.deepEqual(ev.warnings, []);
  g.models.at(-1).status = "active";
  assert.deepEqual(codes(g), ["too-many-sellswords"]);
});

test("battle log: obols go into the treasury and back out", () => {
  const g = example();
  addBattle(g, { mission: "missions/relic-hunters", result: "win", obols: 41 }, catalog);
  assert.equal(g.treasury, 115 + 41);
  assert.equal(g.history.length, 1);
  assert.equal(evaluate(g, catalog).budget, null);
  removeBattle(g, 0);
  assert.equal(g.treasury, 115);
});

test("purchases and sales are recorded, then handed to the next battle's log entry", async () => {
  const { buyGear, sellGear, recruit, record } = await import("../web/js/builder/campaign.js");
  const g = example();
  startCampaign(g, catalog);                           // 115
  buyUpgrade(g, "lair-upgrades/bell-tower", catalog);
  buyGear(g, catalog, "m3", "armour", "armours/light-armour");
  sellGear(g, catalog, "m3", "weapons", 0);
  recruit(g, catalog, "minions/skeletal-husk", "melee-weapons/improvised-weapon");
  hireSellsword(g, "sellswords/desperate-rabble", catalog, { free: true });
  assert.deepEqual(g.campaign.transactions.map(t => [t.type, t.obols]),
    [["upgrade", -50], ["buy", -20], ["sell", 5], ["recruit", -50], ["hire-free", 0]]);
  assert.equal(g.treasury, 115 - 50 - 20 + 5 - 50);
  addBattle(g, { result: "win", obols: 30 }, catalog);
  assert.equal(g.history.at(-1).transactions.length, 5);
  assert.deepEqual(g.campaign.transactions, []);
});

test("recruiting and hiring under a lock take the covenant keyword; a Ghast keeps Plasm", async () => {
  const { recruit } = await import("../web/js/builder/campaign.js");
  const { newGathering } = await import("../web/js/builder/gathering.js");
  const g = newGathering({ covenant: "covenants/cairn-born" });
  assert.equal(recruit(g, catalog, "minions/familiar").affinity, "bone");
  assert.equal(recruit(g, catalog, "minions/ghast-husk").affinity, "plasm");
  const free = newGathering({ covenant: "covenants/recusant-maleficar" });
  assert.equal(recruit(free, catalog, "minions/familiar").affinity, null);
});

test("hiring a sellsword under a locked covenant takes the forced keyword, paid or free", async () => {
  const { newGathering } = await import("../web/js/builder/gathering.js");
  const g = newGathering({ covenant: "covenants/cairn-born" });
  g.campaign = { ...(g.campaign || {}), treasury: 100 };
  assert.equal(hireSellsword(g, "sellswords/blightblade-beast-hunter", catalog).affinity, "bone");
  assert.equal(hireSellsword(g, "sellswords/desperate-rabble", catalog, { free: true }).affinity, "bone");
  const free = newGathering({ covenant: "covenants/recusant-maleficar" });
  free.campaign = { ...(free.campaign || {}), treasury: 100 };
  assert.equal(hireSellsword(free, "sellswords/desperate-rabble", catalog, { free: true }).affinity, null);
});

test("a completed ambition leaves the active list, repeats stack, undo restores it", () => {
  const g = example();
  startCampaign(g, catalog);
  const k = "ambitions/build-a-sanctuary";
  const goal = Number(catalog.row(k).goal);
  g.ambitions.active.push(k);
  tickAmbition(g, k, catalog, goal);
  completeAmbition(g, k, catalog);
  assert.ok(!g.ambitions.active.includes(k));
  assert.equal(g.ambitions.completed, 1);
  assert.equal(completedCount(g, k), 1);
  // A repeat is a deliberate re-add; it stacks.
  g.ambitions.active.push(k);
  tickAmbition(g, k, catalog, goal);
  completeAmbition(g, k, catalog);
  assert.equal(completedCount(g, k), 2);
  assert.equal(g.ambitions.completed, 2);
  assert.equal(evaluate(g, catalog).deploymentLimit, 450);
  const last = g.ambitions.log.at(-1).id;
  assert.ok(undoAmbition(g, last, catalog));
  assert.deepEqual(g.ambitions.active, [k]);
  assert.equal(g.ambitions.progress[k], goal);
  assert.equal(g.ambitions.completed, 1);
  assert.equal(completedCount(g, k), 1);
});

test("undo with four active ambitions never exceeds four", () => {
  const g = example();
  startCampaign(g, catalog);
  const k = "ambitions/build-a-sanctuary";
  g.ambitions.active.push(k);
  tickAmbition(g, k, catalog, Number(catalog.row(k).goal));
  completeAmbition(g, k, catalog);
  g.ambitions.active.push("ambitions/rain-iron-sleet", "ambitions/scour-the-lands",
    "ambitions/commune-with-the-truth", "ambitions/test-the-limits-of-undeath");
  undoAmbition(g, g.ambitions.log[0].id, catalog);
  assert.equal(g.ambitions.active.length, 4);
  assert.ok(!g.ambitions.active.includes(k));
  assert.equal(g.ambitions.progress[k], Number(catalog.row(k).goal));  // kept, "Make active" later
  assert.equal(g.ambitions.completed, 0);
});

test("a saved campaign's active ambition with a log entry is left as it is", () => {
  const g = example();
  const k = "ambitions/build-a-sanctuary";
  g.ambitions = { active: [k], progress: { [k]: 0 }, completed: 1, greaterClaimed: 0,
                  log: [{ id: "a1", ambition: k, to: null, applied: {} }] };
  assert.deepEqual(g.ambitions.active, [k]);
  assert.equal(completedCount(g, k), 1);
});

test("removing a model moves its treasures and gear to the stashes, and names them", () => {
  const g = example();
  startCampaign(g, catalog);
  const m = g.models[1];
  giveTreasure(g, "minor-treasures/blade-oil", m.uid);
  const c = carriedBy(m);
  assert.deepEqual(c.treasures, ["minor-treasures/blade-oil"]);
  const n = (g.gearStash || []).length;
  const out = dismissModel(g, catalog, m.uid);
  assert.ok(!g.models.some(x => x.uid === m.uid));
  assert.deepEqual(out.treasures, c.treasures);
  assert.ok(g.stash.includes("minor-treasures/blade-oil"));
  assert.equal(g.gearStash.length, n + c.gear.length);
});

test("a sellsword can't be bought gear at the Markets", () => {
  const g = example();
  startCampaign(g, catalog);
  const s = hireSellsword(g, "sellswords/blightblade-beast-hunter", catalog);
  const t = g.treasury;
  assert.equal(canBuyGear(s), false);
  assert.throws(() => buyGear(g, catalog, s.uid, "weapons", "melee-weapons/great-weapon"), { code: "sellswordGear" });
  assert.equal(g.treasury, t);
  assert.equal(canBuyGear(g.models[0]), true);
  assert.deepEqual(carriedBy(s).gear, []);
});

test("quick Log battle ends the battle like Finish: alchemy reopens, scenario and omen flags clear", async () => {
  const { addBattle: add, ensureCampaign: ens } = await import("../web/js/builder/campaign.js");
  const g = { id: "q", models: [], treasury: 10 };
  ens(g, catalog);
  Object.assign(g.campaign, { nextScenario: { x: 1 }, omenAgreed: true, omenRerolled: true, alchemyBought: true });
  add(g, { obols: 5 }, catalog);
  assert.equal(g.campaign.nextScenario, null);
  assert.equal(g.campaign.omenAgreed, false);
  assert.equal(g.campaign.omenRerolled, false);
  assert.equal(g.campaign.alchemyBought, false);
});

test("a pending treasure lives in campaign state: survives a JSON round trip, clears on null", async () => {
  const { setPendingTreasure: set, getPendingTreasure: get } = await import("../web/js/builder/campaign.js");
  const g = { id: "p", models: [] };
  set(g, { kind: "minor", ambition: "a" });
  const copy = JSON.parse(JSON.stringify(g));
  assert.deepEqual(get(copy), { kind: "minor", ambition: "a" });
  set(g, null);
  assert.equal(get(g), null);
  assert.equal("pendingTreasure" in g.campaign, false);
});

test("undo after removing a model restores it, its treasures and gear, and empties the stashes", () => {
  const g = example();
  startCampaign(g, catalog);
  const m = g.models[1];
  giveTreasure(g, "minor-treasures/blade-oil", m.uid);
  const whole = JSON.stringify(g);
  const gearBefore = (g.gearStash || []).length;
  pushUndo("t", g, null);                               // what the Builder's edit() does first
  dismissModel(g, catalog, m.uid);
  assert.ok(g.stash.includes("minor-treasures/blade-oil"));
  const back = popUndo("t", null);
  assert.equal(JSON.stringify(back), whole);
  assert.ok(back.models.some(x => x.uid === m.uid && x.treasures.includes("minor-treasures/blade-oil")));
  assert.ok(!back.stash.includes("minor-treasures/blade-oil"));
  assert.equal((back.gearStash || []).length, gearBefore);
});
