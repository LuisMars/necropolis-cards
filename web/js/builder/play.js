/**
 * Play mode state: what a player tallies at the table. No DOM.
 *
 * Rulebook v0.9: turns run initiative step, gathering step (players alternate
 * activating single models until all have activated), others step, then the
 * turn ends (p.7). A model spends AP on actions; Lurk ends its activation, and
 * it may activate again later in the turn WITHOUT restoring AP (p.8). So AP
 * spent and "activated" both clear on a new turn, and HP lost does not. A model
 * at 0 HP is Shattered (p.10).
 *
 * The state lives beside a gathering, keyed by its id and by model uid, never
 * inside the gathering.
 *
 * Mana (p.6-7, p.10-11): at deployment the gathering gets mana dice of each type
 * equal to its leader's mana points; they are one pool shared by the whole
 * gathering, not per model. Bid dice are lost (p.7); a leader crossing a mana
 * token from a Shattered model adds a die of that type (p.10). So the pool is
 * stored as a signed change per type against the leader's points: `mana`.
 * A new turn leaves it alone.
 */
export const MANA_TYPES = ["blood", "bone", "plasm"];
const fresh = () => ({ turn: 1, models: {}, mana: {} });
const int = (v, lo, hi) => { v = Math.floor(+v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo; };
const copy = (s) => ({ turn: s.turn, models: JSON.parse(JSON.stringify(s.models)), mana: { ...(s.mana || {}) } });

/** Whatever was stored becomes a valid state for models with ids `uids`. */
export function clean(s, uids = []) {
  const o = fresh();
  if (!s || typeof s !== "object") return o;
  o.turn = int(s.turn, 1, 999);
  for (const t of MANA_TYPES) { const d = s.mana?.[t] ? int(s.mana[t], -99, 99) : 0; if (d) o.mana[t] = d; }
  const src = s.models && typeof s.models === "object" ? s.models : {};
  for (const [uid, m] of Object.entries(src)) {
    if (!uids.includes(uid) || !m || typeof m !== "object") continue;
    const x = {};
    const hp = int(m.hp, 0, 99), ap = int(m.ap, 0, 99);
    if (hp) x.hp = hp;
    if (ap) x.ap = ap;
    if (m.act) x.act = 1;
    if (Object.keys(x).length) o.models[uid] = x;
  }
  return o;
}

export const mark = (s, uid) => s.models[uid] || {};
/** HP left (never below 0) and AP left (never below 0) for a model. */
export const hpLeft = (s, uid, maxHp) => Math.max(0, maxHp - (mark(s, uid).hp || 0));
export const apLeft = (s, uid, maxAp) => Math.max(0, maxAp - (mark(s, uid).ap || 0));
export const isShattered = (s, uid, maxHp) => maxHp > 0 && hpLeft(s, uid, maxHp) === 0;

function put(o, uid, m) {
  if (Object.keys(m).length) o.models[uid] = m; else delete o.models[uid];
  return o;
}
function bump(s, uid, key, d, max) {
  const o = copy(s), m = o.models[uid] || {};
  const v = int((m[key] || 0) + d, 0, max);
  if (v) m[key] = v; else delete m[key];
  return put(o, uid, m);
}
/** HP lost by `d` (negative restores), clamped to 0..maxHp. */
export const loseHp = (s, uid, d, maxHp) => bump(s, uid, "hp", d, Math.max(0, maxHp));
/** AP spent by `d` (negative gives back), clamped to 0..maxAp. */
export const spendAp = (s, uid, d, maxAp) => bump(s, uid, "ap", d, Math.max(0, maxAp));
export function toggleActivated(s, uid) {
  const o = copy(s), m = o.models[uid] || {};
  if (m.act) delete m.act; else m.act = 1;
  return put(o, uid, m);
}
/** The turn ends: nobody has activated, all AP is back, HP lost stays. */
export function nextTurn(s) {
  const o = copy(s);
  o.turn = Math.min(999, o.turn + 1);
  for (const uid of Object.keys(o.models)) {
    delete o.models[uid].act; delete o.models[uid].ap;
    if (!Object.keys(o.models[uid]).length) delete o.models[uid];
  }
  return o;
}
/** Dice left of one type, given the leader's points `base` of it. */
export const manaLeft = (s, type, base) => Math.max(0, base + (s.mana?.[type] || 0));
/** One die more (d > 0) or fewer (d < 0) of a type; never below 0 dice, never above 99. */
export function changeMana(s, type, d, base) {
  const o = copy(s);
  const v = Math.min(99, Math.max(0, manaLeft(s, type, base) + d)) - base;
  if (v) o.mana[type] = v; else delete o.mana[type];
  return o;
}
/** A new game: turn 1, everyone at full HP and AP, nobody activated. */
export const reset = () => fresh();
export const isFresh = (s) => s.turn === 1 && !Object.keys(s.models).length && !Object.keys(s.mana || {}).length;
export const activatedCount = (s, uids) => uids.filter((u) => mark(s, u).act).length;

/** After a battle every model is restored to full HP (p.66) and the next game starts fresh. */
export const afterBattle = reset;
/** Models on the table: reserve models are not deployed (p.17: players choose whom to field). */
export const isReserve = (m) => (m.status || "active") === "reserve";
export const onTable = (models, showReserve) => models.filter((m) => showReserve || !isReserve(m));
/** Mana points the leader has but has not split among the types (reward mana). */
export const unassignedMana = (allowed, split) => Math.max(0, (Number(allowed) || 0) - (Number(split) || 0));

/** HP left set to `v` (clamped to 0..maxHp): the quick way to enter a big hit. */
export const setHpLeft = (s, uid, v, maxHp) => loseHp(s, uid, maxHp - int(v, 0, Math.max(0, maxHp)) - (mark(s, uid).hp || 0), maxHp);

/** Play history: snapshots of past states, oldest first, most recent `max` kept. Pure. */
export const HISTORY_MAX = 50;
export const pushHistory = (h, s, max = HISTORY_MAX) => [...h, copy(s)].slice(-max);
export const canUndo = (h) => h.length > 0;
/** `{ state, history }` after undo; state is null when there is nothing to undo. */
export const popHistory = (h) => h.length ? { state: h[h.length - 1], history: h.slice(0, -1) } : { state: null, history: h };
