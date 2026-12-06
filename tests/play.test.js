import { test } from "node:test";
import assert from "node:assert/strict";
import * as P from "../web/js/builder/play.js";

const base = () => P.clean({ turn: 1, models: {} }, ["a", "b"]);

test("HP lost and AP spent clamp to the model's maximum and restore", () => {
  let s = P.loseHp(base(), "a", 3, 5);
  assert.equal(P.hpLeft(s, "a", 5), 2);
  s = P.loseHp(s, "a", 9, 5);
  assert.equal(P.hpLeft(s, "a", 5), 0);
  assert.ok(P.isShattered(s, "a", 5));
  s = P.loseHp(s, "a", -99, 5);
  assert.equal(P.hpLeft(s, "a", 5), 5);
  assert.deepEqual(s.models, {});
  s = P.spendAp(P.spendAp(base(), "b", 1, 2), "b", 5, 2);
  assert.equal(P.apLeft(s, "b", 2), 0);
});

test("next turn clears activated and AP, keeps HP lost, adds one turn", () => {
  let s = P.loseHp(base(), "a", 2, 10);
  s = P.spendAp(s, "a", 1, 2);
  s = P.toggleActivated(s, "a");
  s = P.toggleActivated(P.spendAp(s, "b", 2, 2), "b");
  const n = P.nextTurn(s);
  assert.equal(n.turn, 2);
  assert.deepEqual(n.models, { a: { hp: 2 } });
  assert.equal(s.turn, 1, "input not mutated");
  assert.equal(P.activatedCount(s, ["a", "b"]), 2);
});

test("lurk: a model activated again keeps its spent AP until the turn ends", () => {
  let s = P.spendAp(base(), "a", 1, 2);
  s = P.toggleActivated(s, "a");
  s = P.toggleActivated(s, "a");
  assert.equal(P.apLeft(s, "a", 2), 1);
});

test("reset gives turn 1 and an empty state", () => {
  const s = P.nextTurn(P.loseHp(base(), "a", 1, 3));
  assert.ok(!P.isFresh(s));
  assert.ok(P.isFresh(P.reset()));
});

test("clean drops removed models and bad values", () => {
  const s = P.clean({ turn: "x", models: { a: { hp: -4, ap: 2.7, act: 1 }, gone: { hp: 1 }, b: null } }, ["a", "b"]);
  assert.equal(s.turn, 1);
  assert.deepEqual(s.models, { a: { ap: 2, act: 1 } });
  assert.deepEqual(P.clean(null, ["a"]), { turn: 1, models: {}, mana: {} });
});

test("mana is a shared pool: changes are kept against the leader's points and survive a new turn", () => {
  let s = P.changeMana(base(), "blood", -1, 2);
  assert.equal(P.manaLeft(s, "blood", 2), 1);
  s = P.nextTurn(s);
  assert.equal(P.manaLeft(s, "blood", 2), 1);
  s = P.changeMana(P.changeMana(s, "blood", -5, 2), "bone", 1, 0);
  assert.equal(P.manaLeft(s, "blood", 2), 0);
  assert.equal(P.manaLeft(s, "bone", 0), 1);
  assert.ok(!P.isFresh(s));
  assert.deepEqual(P.clean(JSON.parse(JSON.stringify(s)), []).mana, s.mana);
  assert.ok(P.isFresh(P.reset()));
});

test("after a battle every model is back at full HP and the game starts fresh", () => {
  let s = P.loseHp(base(), "a", 3, 5);
  s = P.nextTurn(P.toggleActivated(s, "b"));
  const n = P.afterBattle(s);
  assert.equal(P.hpLeft(n, "a", 5), 5);
  assert.ok(P.isFresh(n));
});

test("reserve models are hidden from Play unless asked for", () => {
  const ms = [{ uid: "a" }, { uid: "b", status: "reserve" }, { uid: "c", status: "active" }];
  assert.deepEqual(P.onTable(ms, false).map((m) => m.uid), ["a", "c"]);
  assert.equal(P.onTable(ms, true).length, 3);
});

test("mana points not yet split by type are reported", () => {
  assert.equal(P.unassignedMana(4, 3), 1);
  assert.equal(P.unassignedMana(3, 3), 0);
  assert.equal(P.unassignedMana(2, 3), 0);
});

test("play history: push, undo in order, capped, snapshots are independent", () => {
  let h = [], s = base();
  h = P.pushHistory(h, s); s = P.loseHp(s, "a", 2, 5);
  h = P.pushHistory(h, s); s = P.nextTurn(s);
  assert.ok(P.canUndo(h));
  let r = P.popHistory(h);
  assert.equal(P.hpLeft(r.state, "a", 5), 3);
  assert.equal(r.state.turn, 1);
  r = P.popHistory(r.history);
  assert.ok(P.isFresh(r.state));
  assert.equal(P.popHistory(r.history).state, null);
  let big = []; for (let i = 0; i < 60; i++) big = P.pushHistory(big, base());
  assert.equal(big.length, P.HISTORY_MAX);
});

test("setHpLeft sets HP left directly and clamps", () => {
  let s = P.setHpLeft(base(), "a", 2, 17);
  assert.equal(P.hpLeft(s, "a", 17), 2);
  s = P.setHpLeft(s, "a", 99, 17);
  assert.equal(P.hpLeft(s, "a", 17), 17);
  s = P.setHpLeft(s, "a", -4, 17);
  assert.ok(P.isShattered(s, "a", 17));
});
