/**
 * Gathering edits with no page: the rulebook set-up steps the old
 * builder-tab.js kept inside its view (add a model, change its type, set the
 * covenant, add or remove an item). Each changes the gathering in place;
 * the caller works on a copy (app.js `commit`).
 */
import { state } from "../../web/js/state.js";
import { newModel } from "../../web/js/builder/gathering.js";
import { categoryOf } from "../../web/js/builder/catalog.js";
import {
  evaluate, forcedAffinity, allowedAffinities, switchCovenantAffinities, campaignStarted,
} from "../../web/js/builder/rules.js";
import { startingWeapon, retype, buyPrice, buyGear, takeGear } from "../../web/js/builder/campaign.js";
import { defaultWeapon } from "../../web/js/builder/codec.js";
import { describe } from "../../web/js/builder/messages.js";
import { lang } from "./words.js";

const cat = () => state.catalog;
export const isLeaderKey = (key) => categoryOf(key) === "leaders";
export const findModel = (g, uid) => g.models.find(m => m.uid === uid);
export const GEAR = ["weapons", "armour", "equipment"];
export const improvised = (key) => /improvised-weapon$/.test(key);

/** A new model of type `key`, set up the way the rulebook starts it. */
export function addModel(g, key) {
  const m = newModel(g, { profile: key, affinity: forcedAffinity(g, key, cat()), weapons: [startingWeapon(cat(), key)] });
  if (isLeaderKey(key)) {
    m.spells = ["spells/summon"];
    const cov = cat().covenant(g.covenant);
    if (cov?.leader_trait) m.traits = [cov.leader_trait];
    g.models.unshift(m);
  } else g.models.push(m);
  return m;
}

/** Set the covenant; returns the models whose keyword it moved. */
export function setCovenant(g, key) {
  const old = cat().covenant(g.covenant);
  const cov = cat().covenant(key);
  g.covenant = key || null;
  const leader = g.models.find(m => isLeaderKey(m.profile));
  if (leader) {
    leader.traits = leader.traits.filter(t => t !== old?.leader_trait);
    if (cov?.leader_trait && !leader.traits.includes(cov.leader_trait)) leader.traits.unshift(cov.leader_trait);
  }
  return switchCovenantAffinities(g, cat());
}

/** Change a model's type; returns the obols a campaign retype charged. */
export function changeProfile(g, m, key) {
  let charged = 0;
  if (campaignStarted(g) && key !== m.profile) charged = retype(g, cat(), m.uid, key) || 0;
  const wasLeader = isLeaderKey(m.profile);
  const started = m.weapons.length === 1 ? startingWeapon(cat(), m.profile) : null;
  m.profile = key;
  const allowed = allowedAffinities(cat(), key);
  const force = forcedAffinity(g, key, cat());
  if (force) m.affinity = force;
  else if (!allowed.includes(m.affinity)) m.affinity = null;
  if (isLeaderKey(key) && !wasLeader) {
    if (!m.spells.includes("spells/summon")) m.spells.unshift("spells/summon");
    const cov = cat().covenant(g.covenant);
    if (cov?.leader_trait && !m.traits.includes(cov.leader_trait)) m.traits.unshift(cov.leader_trait);
  }
  if (m.weapons.length !== 1) return charged;
  const next = startingWeapon(cat(), key);
  const free = improvised(m.weapons[0]);
  const inCampaign = campaignStarted(g);
  if (m.weapons[0] === next || !(free || (!inCampaign && m.weapons[0] === started))) return charged;
  if (inCampaign && buyPrice(g, cat(), next)) buyGear(g, cat(), m.uid, "weapons", next);
  else m.weapons = [next];
  return charged;
}

/** Add an item to a list; in a campaign gear is bought at the Bazaar price. */
export function addItem(g, m, list, key) {
  if (campaignStarted(g) && GEAR.includes(list)) return buyGear(g, cat(), m.uid, list, key);
  const lone = list === "weapons" && m.weapons.length === 1 && improvised(m.weapons[0]) && !improvised(key);
  if (lone && categoryOf(key) !== "thrown-weapons") m.weapons = [];
  m[list].push(key);
}

/** Remove the i-th item of a list (a model always keeps a weapon). */
export function removeItem(g, uid, list, i) {
  const m = findModel(g, uid);
  m[list].splice(Number(i), 1);
  if (list === "weapons" && !m.weapons.length) m.weapons.push(defaultWeapon(cat(), m.profile));
}

/** What the picker adds: "list|key", or "stash|i" from the campaign stash. */
export function pickerAdd(g, uid, value) {
  const [list, key] = value.split("|");
  if (list === "stash") takeGear(g, uid, Number(key));
  else if (list && key) addItem(g, findModel(g, uid), list, key);
}

/* ---- trial runs: what a change would do --------------------------------- */

const wkey = (w) => `${w.code}|${w.model || ""}|${w.item || ""}`;

/** Warnings of `after` that `before` didn't have (as counted multisets). */
export function freshWarnings(before, after) {
  const left = new Map();
  for (const w of before) left.set(wkey(w), (left.get(wkey(w)) || 0) + 1);
  return after.filter(w => { const n = left.get(wkey(w)) || 0; if (n) left.set(wkey(w), n - 1); return !n; });
}

/**
 * Try `apply(copy)` on a copy of `g`. Returns { g, ev, delta, total, fresh,
 * fixed, reason, error } — the first new problem as a sentence in `reason`.
 */
let memo = { sig: "", ev: null };
/** evaluate(g), kept for the next call on the same gathering (a picker asks once per row). */
export function baseline(g) {
  const sig = JSON.stringify(g);
  if (memo.sig !== sig) memo = { sig, ev: evaluate(g, cat()) };
  return memo.ev;
}

export function trial(g, apply, uid = null) {
  const ev0 = baseline(g);
  const copy = structuredClone(g);
  try { apply(copy); } catch (err) { return { error: err, reason: err.message || "", delta: 0, total: ev0.total, fresh: [], fixed: [] }; }
  const ev = evaluate(copy, cat());
  const fresh = freshWarnings(ev0.warnings, ev.warnings);
  const fixed = freshWarnings(ev.warnings, ev0.warnings);
  const first = fresh.find(w => w.model === uid) || fresh[0];
  return {
    g: copy, ev, delta: ev.total - ev0.total, total: ev.total, fresh, fixed,
    reason: first ? describe(first, cat(), lang()) : "",
  };
}
