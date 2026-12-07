/**
 * Play mode view for the Builder: turn counter, and per model HP, AP and an
 * activated flag. State is kept per gathering id in its own localStorage key
 * (this device only, never in the gathering, a draft, an export or a sync),
 * so the gathering and the draft bar are never touched.
 */
import * as P from "./builder/play.js";
import { LS } from "./sync/keys.js";
import { label, plural, keyword } from "./builder/messages.js";
import { icon } from "./lucide.js";
import { ruleLines, openKey, playItems } from "./builder/rulehelp.js";
import { pickField } from "./i18n.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function readAll() {
  try { const v = JSON.parse(localStorage.getItem(LS.play) || "{}"); return v && typeof v === "object" ? v : {}; }
  catch { return {}; }
}
/** The saved state of a gathering, made valid for its current models. */
/** The Desperate Rabble is deployed as 3 models (p.74), each with its own HP and activation. */
export const RABBLE = "sellswords/desperate-rabble";
export const RABBLE_MODELS = 3;
/** Play ids of a model: its uid, or uid, uid~2, uid~3 for the Rabble. */
export const slotsOf = (m) => m.profile === RABBLE
  ? Array.from({ length: RABBLE_MODELS }, (_, n) => (n ? `${m.uid}~${n + 1}` : m.uid)) : [m.uid];

export function loadPlay(g) {
  return P.clean(readAll()[g.id], g.models.flatMap(slotsOf));
}
export function savePlay(g, s) {
  const all = readAll();
  if (P.isFresh(s)) delete all[g.id]; else all[g.id] = s;
  try {
    if (Object.keys(all).length) localStorage.setItem(LS.play, JSON.stringify(all));
    else localStorage.removeItem(LS.play);
  } catch { /* the tally just isn't remembered */ }
}

/** The leader's mana points per type: the gathering's starting mana dice (p.7). */
const leaderMana = (g) => g.models.find((m) => m.mana && Object.values(m.mana).some(Number))?.mana || {};

/** Rule chips open in memory only, like the model card's. */
const openRules = new Set();
let showReserve = false;
export function toggleReserve() { showReserve = !showReserve; }
export function toggleRule(k) { if (openRules.has(k)) openRules.delete(k); else openRules.add(k); }

/** Keep the screen on while the Play view is shown: Wake Lock where it exists,
 *  asked again when the page comes back to the front, released on leave. */
let lock = null, wanted = false;
async function acquire() {
  if (!wanted || lock || document.visibilityState !== "visible" || !navigator.wakeLock) return;
  try {
    lock = await navigator.wakeLock.request("screen");
    lock.addEventListener?.("release", () => { lock = null; });
    if (!wanted) release();
  } catch { lock = null; }
}
function release() { const l = lock; lock = null; try { l?.release?.(); } catch { /* already gone */ } }
export function keepAwake(on) {
  if (on === wanted) return;
  wanted = on;
  if (on) { document.addEventListener("visibilitychange", acquire); acquire(); }
  else { document.removeEventListener("visibilitychange", acquire); release(); }
}

/** Undo history per gathering id, in memory only (a reload starts empty). */
const history = new Map();
export const canUndoPlay = (g) => P.canUndo(history.get(g.id) || []);
export function undoPlay(g) {
  const r = P.popHistory(history.get(g.id) || []);
  if (!r.state) return false;
  history.set(g.id, r.history);
  savePlay(g, P.clean(r.state, g.models.flatMap(slotsOf)));
  return true;
}

/** Apply a play button (data-act pl-*) and save. Returns true if handled. */
export function playAction(g, ev, act, uid, value) {
  const s = loadPlay(g);
  const i = g.models.findIndex((m) => m.uid === String(uid).split("~")[0]);
  const st = i >= 0 ? ev.models[i].stats : {};
  const hp = st.hp || 0, ap = st.ap || 0;
  let n;
  switch (act) {
    case "pl-hp-": n = P.loseHp(s, uid, 1, hp); break;
    case "pl-hp+": n = P.loseHp(s, uid, -1, hp); break;
    case "pl-ap-": n = P.spendAp(s, uid, 1, ap); break;
    case "pl-ap+": n = P.spendAp(s, uid, -1, ap); break;
    case "pl-hp-set": n = P.setHpLeft(s, uid, value, hp); break;
    case "pl-act": n = P.toggleActivated(s, uid); break;
    case "pl-mana-": case "pl-mana+":
      n = P.changeMana(s, uid, act === "pl-mana+" ? 1 : -1, leaderMana(g)[uid] || 0); break;
    case "pl-next": n = P.nextTurn(s); break;
    case "pl-reset": n = P.reset(); break;
    default: return false;
  }
  history.set(g.id, P.pushHistory(history.get(g.id) || [], s));
  savePlay(g, n);
  return true;
}


const target = (n) => (n == null ? "—" : `${n}+`);
const clean = (v) => { const s = String(v ?? "").trim(); return s === "—" || s === "-" ? "" : s; };
/** The five profile stats as aligned cells (AP, Move, Violence, Ranged, HP max). */
const statStrip = (st, L) => `<span class="bd-play-stats">${[["ap", st.ap], ["move", st.move], ["violence", target(st.violence)],
  ["ranged", target(st.ranged)], ["hp", st.hp]].map(([k, v]) => `<span class="bd-play-stat"><i>${esc(k === "move" ? L("moveShort") : L(k))}</i><b>${esc(String(v ?? "—"))}</b></span>`).join("")}</span>`;
/** What a player reads mid-game from a card row: weapon attacks/damage/range, spell AP/channel, armour value. */
function numsOf(row, lang, L) {
  if (!row) return "";
  const g = (k) => clean(pickField(row, k, lang));
  const out = [], s = (gl, v) => `<span class="bd-play-n">${gl ? icon(gl) : ""}${esc(v)}</span>`;
  if (row.damage != null && (row.range != null || row.attacks != null)) {
    if (g("attacks")) out.push(s("diamond", g("attacks")));
    if (g("damage")) out.push(s("", g("damage").replace(/\s+/g, "")));
    if (g("range")) out.push(s("", `${g("range")}"`));
  } else if (row.channel != null || (row.ap != null && row.school != null)) {
    if (g("ap")) out.push(s("bolt", g("ap")));
    if (g("channel")) out.push(s("", `${L("channelShort")} ${g("channel")}`));
  } else if (clean(row.armour)) out.push(s("shield", clean(row.armour)));
  return out.join("");
}

const btn = (act, uid, text, aria, extra = "") =>
  `<button type="button" class="secondary bd-play-btn" data-act="${act}"${uid ? ` data-uid="${esc(uid)}"` : ""} aria-label="${esc(aria)}"${extra}>${text}</button>`;

/** `nameOf(model)` gives the name to show (own name, else its profile). */
export function playHtml(g, ev, lang, nameOf, catalog = null) {
  const L = (k) => label(k, lang);
  const s = loadPlay(g);
  const shown = P.onTable(g.models, showReserve);
  const uids = shown.flatMap(slotsOf);
  const nReserve = g.models.filter(P.isReserve).length;
  const one = (m, key, list, i) => {
    const row = catalog.row(key);
    const lines = ruleLines(row, lang, L);
    const name = (row && pickField(row, "name", lang)) || key;
    const n0 = numsOf(row, lang, L), nums = n0 ? `<span class="bd-play-nums">${n0}</span>` : "";
    if (!lines.length) return `<span class="bd-item bd-play-item"><span class="bd-play-iname">${esc(name)}</span>${nums}</span>`;
    const rk = openKey(m.uid, list, key), open = openRules.has(rk), id = `bd-play-rule-${esc(m.uid)}-${list}-${i}`;
    return `<span class="bd-item bd-play-item has-rule${open ? " open" : ""}"><button type="button" class="bd-term bd-play-iname" data-act="pl-rule" data-rk="${esc(rk)}" aria-expanded="${open}" aria-controls="${id}">${esc(name)}</button>${nums}` +
      `<span class="bd-rule" id="${id}"${open ? "" : " hidden"}>${lines.map((t) => `<span>${esc(t)}</span>`).join("")}</span></span>`;
  };
  const group = (m, list, keys, lbl) => keys.length
    ? `<div class="bd-play-grp"><h4>${esc(L(lbl))}</h4><div class="bd-play-items">${keys.map((k, i) => one(m, k, list, i)).join("")}</div></div>` : "";
  const ownRules = (m) => {
    const row = catalog.row(m.profile);
    const t = clean(row && pickField(row, "special_rules", lang));
    if (!t) return "";
    const rk = openKey(m.uid, "play-own", m.profile), open = openRules.has(rk), id = `bd-play-own-${esc(m.uid)}`;
    return `<span class="bd-item bd-play-item has-rule${open ? " open" : ""}"><button type="button" class="bd-term bd-play-iname" data-act="pl-rule" data-rk="${esc(rk)}" aria-expanded="${open}" aria-controls="${id}">${esc(L("playRules"))}</button>` +
      `<span class="bd-rule" id="${id}"${open ? "" : " hidden"}>${t.split(/\n+/).filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("")}</span></span>`;
  };
  const chips = (m) => !catalog ? "" : [
    group(m, "weapons", m.weapons || [], "weapons"), group(m, "spells", m.spells || [], "spells"),
    group(m, "armour", m.armour || [], "armourShort"),
    group(m, "equipment", [...(m.equipment || []), ...(m.treasures || [])], "equipment"),
    group(m, "traits", m.traits || [], "traits"),
    ownRules(m) ? `<div class="bd-play-grp"><div class="bd-play-items">${ownRules(m)}</div></div>` : "",
  ].join("");
  const rows = g.models.flatMap((m0, i) => shown.includes(m0)
    ? slotsOf(m0).map((id, n, all) => ({ m: { ...m0, uid: id, _real: m0.uid }, i, n, many: all.length > 1 })) : []).map(({ m, i, n, many }) => {
    const st = ev.models[i].stats || {};
    const name = nameOf(m) + (many ? ` ${n + 1}` : "");
    const hp = st.hp || 0, ap = st.ap || 0, mk = P.mark(s, m.uid);
    const dead = P.isShattered(s, m.uid, hp);
    return `<li class="bd-play-row${P.isReserve(m) ? " reserve" : ""}${mk.act ? " done" : ""}${dead ? " shattered" : ""}">
      <div class="bd-play-head"><div class="bd-play-id"><h3 class="bd-play-name">${esc(name)}${dead ? ` <span class="bd-play-tag">${esc(L("playShattered"))}</span>` : ""}${P.isReserve(m) ? ` <span class="bd-play-tag">${esc(L("playReserve"))}</span>` : ""}</h3>
        <span class="bd-play-kw">${esc([...(ev.models[i].keywords || []).map((k) => keyword(k, lang)), ev.models[i].affinity ? label(ev.models[i].affinity, lang) : ""].filter(Boolean).filter((v, j, a) => a.indexOf(v) === j).join(" · "))}</span></div>
      ${btn("pl-act", m.uid, esc(L("playActivated")), `${L("playActivated")}: ${name}`, ` aria-pressed="${!!mk.act}"`)}</div>
      ${statStrip(st, L)}
      <div class="bd-play-ctls"><div class="bd-play-ctl"><span class="bd-play-lbl">${esc(L("playHp"))}</span>
        ${btn("pl-hp-", m.uid, "&minus;", `${L("playHpLose")} ${name}`)}
        <button type="button" class="bd-play-val bd-play-set" data-act="pl-hp-set" data-uid="${esc(m.uid)}" data-max="${hp}" aria-label="${esc(`${L("playHpSet")} ${name}`)}">${P.hpLeft(s, m.uid, hp)}<span class="bd-play-of">/${hp}</span></button>
        ${btn("pl-hp+", m.uid, "+", `${L("playHpRestore")} ${name}`)}</div>
      <div class="bd-play-ctl"><span class="bd-play-lbl">${esc(L("playAp"))}</span>
        ${btn("pl-ap-", m.uid, "&minus;", `${L("playApSpend")} ${name}`)}
        <b class="bd-play-val">${P.apLeft(s, m.uid, ap)}<span class="bd-play-of">/${ap}</span></b>
        ${btn("pl-ap+", m.uid, "+", `${L("playApBack")} ${name}`)}</div></div>
      ${(() => { const c = chips({ ...m, uid: m._real }); return c ? `<div class="bd-play-gear">${c}</div>` : ""; })()}
    </li>`;
  }).join("");
  const lm = leaderMana(g);
  const leaderI = g.models.findIndex((m) => m.mana && Object.values(m.mana).some(Number));
  const loose = P.unassignedMana(ev.models[leaderI]?.mana, Object.values(lm).reduce((n, v) => n + (Number(v) || 0), 0));
  const manaCtl = P.MANA_TYPES.map((t) => {
    const base = lm[t] || 0, name = label(t, lang);
    return `<div class="bd-play-ctl"><span class="bd-play-lbl">${esc(name)}</span>
        ${btn("pl-mana-", t, "&minus;", `${L("playManaBid")} ${name}`)}
        <b class="bd-play-val">${P.manaLeft(s, t, base)}</b>
        ${btn("pl-mana+", t, "+", `${L("playManaGain")} ${name}`)}</div>`;
  }).join("");
  const done = P.activatedCount(s, uids);
  return `<section class="bd-play" aria-label="${esc(L("viewPlay"))}">
    <div class="bd-play-bar">
      <b class="bd-play-turn">${esc(L("playTurn"))} ${s.turn}</b>
      <span class="bd-play-count" role="status">${esc(plural("playActivatedN", done, lang, { total: uids.length }))}</span>
      ${btn("pl-next", "", esc(L("playNext")), L("playNext"))}
      ${btn("pl-undo", "", esc(L("playUndo")), L("playUndo"), canUndoPlay(g) ? "" : " disabled")}
      ${nReserve ? btn("pl-reserve", "", esc(L(showReserve ? "playHideReserve" : "playShowReserve").replace("{n}", nReserve)), L("playShowReserve").replace("{n}", nReserve), ` aria-pressed="${showReserve}"`) : ""}
      ${btn("pl-reset", "", esc(L("playReset")), L("playReset"), P.isFresh(s) ? " disabled" : "")}
    </div>
    <div class="bd-play-mana" role="group" aria-label="${esc(L("playMana"))}"><h3 class="bd-play-name">${esc(L("playMana"))}</h3>${manaCtl}${loose ? `<p class="bd-hint" role="status">${esc(plural("playManaLoose", loose, lang))}</p>` : ""}</div>
    ${rows ? `<ul class="bd-play-list">${rows}</ul>` : `<p class="bd-hint">${esc(L("noModels"))}</p>`}
  </section>`;
}
