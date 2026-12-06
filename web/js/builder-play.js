/**
 * Play mode view for the Builder: turn counter, and per model HP, AP and an
 * activated flag. State is kept per gathering id in its own localStorage key
 * (this device only, never in the gathering, a draft, an export or a sync),
 * so the gathering and the draft bar are never touched.
 */
import * as P from "./builder/play.js";
import { LS } from "./sync/keys.js";
import { label, plural } from "./builder/messages.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function readAll() {
  try { const v = JSON.parse(localStorage.getItem(LS.play) || "{}"); return v && typeof v === "object" ? v : {}; }
  catch { return {}; }
}
/** The saved state of a gathering, made valid for its current models. */
export function loadPlay(g) {
  return P.clean(readAll()[g.id], g.models.map((m) => m.uid));
}
export function savePlay(g, s) {
  const all = readAll();
  if (P.isFresh(s)) delete all[g.id]; else all[g.id] = s;
  try {
    if (Object.keys(all).length) localStorage.setItem(LS.play, JSON.stringify(all));
    else localStorage.removeItem(LS.play);
  } catch { /* the tally just isn't remembered */ }
}

/** Apply a play button (data-act pl-*) and save. Returns true if handled. */
export function playAction(g, ev, act, uid) {
  const s = loadPlay(g);
  const i = g.models.findIndex((m) => m.uid === uid);
  const st = i >= 0 ? ev.models[i].stats : {};
  const hp = st.hp || 0, ap = st.ap || 0;
  let n;
  switch (act) {
    case "pl-hp-": n = P.loseHp(s, uid, 1, hp); break;
    case "pl-hp+": n = P.loseHp(s, uid, -1, hp); break;
    case "pl-ap-": n = P.spendAp(s, uid, 1, ap); break;
    case "pl-ap+": n = P.spendAp(s, uid, -1, ap); break;
    case "pl-act": n = P.toggleActivated(s, uid); break;
    case "pl-next": n = P.nextTurn(s); break;
    case "pl-reset": n = P.reset(); break;
    default: return false;
  }
  savePlay(g, n);
  return true;
}

const btn = (act, uid, text, aria, extra = "") =>
  `<button type="button" class="secondary bd-play-btn" data-act="${act}"${uid ? ` data-uid="${esc(uid)}"` : ""} aria-label="${esc(aria)}"${extra}>${text}</button>`;

/** `nameOf(model)` gives the name to show (own name, else its profile). */
export function playHtml(g, ev, lang, nameOf) {
  const L = (k) => label(k, lang);
  const s = loadPlay(g);
  const uids = g.models.map((m) => m.uid);
  const rows = g.models.map((m, i) => {
    const st = ev.models[i].stats || {};
    const name = nameOf(m);
    const hp = st.hp || 0, ap = st.ap || 0, mk = P.mark(s, m.uid);
    const dead = P.isShattered(s, m.uid, hp);
    return `<li class="bd-play-row${mk.act ? " done" : ""}${dead ? " shattered" : ""}">
      <h3 class="bd-play-name">${esc(name)}${dead ? ` <span class="bd-play-tag">${esc(L("playShattered"))}</span>` : ""}</h3>
      <div class="bd-play-ctl"><span class="bd-play-lbl">${esc(L("playHp"))}</span>
        ${btn("pl-hp-", m.uid, "&minus;", `${L("playHpLose")} ${name}`)}
        <b class="bd-play-val">${P.hpLeft(s, m.uid, hp)}<span class="bd-play-of">/${hp}</span></b>
        ${btn("pl-hp+", m.uid, "+", `${L("playHpRestore")} ${name}`)}</div>
      <div class="bd-play-ctl"><span class="bd-play-lbl">${esc(L("playAp"))}</span>
        ${btn("pl-ap-", m.uid, "&minus;", `${L("playApSpend")} ${name}`)}
        <b class="bd-play-val">${P.apLeft(s, m.uid, ap)}<span class="bd-play-of">/${ap}</span></b>
        ${btn("pl-ap+", m.uid, "+", `${L("playApBack")} ${name}`)}</div>
      ${btn("pl-act", m.uid, esc(L("playActivated")), `${L("playActivated")}: ${name}`, ` aria-pressed="${!!mk.act}"`)}
    </li>`;
  }).join("");
  const done = P.activatedCount(s, uids);
  return `<section class="bd-play" aria-label="${esc(L("viewPlay"))}">
    <div class="bd-play-bar">
      <b class="bd-play-turn">${esc(L("playTurn"))} ${s.turn}</b>
      <span class="bd-play-count" role="status">${esc(plural("playActivatedN", done, lang, { total: uids.length }))}</span>
      ${btn("pl-next", "", esc(L("playNext")), L("playNext"))}
      ${btn("pl-reset", "", esc(L("playReset")), L("playReset"), P.isFresh(s) ? " disabled" : "")}
    </div>
    ${rows ? `<ul class="bd-play-list">${rows}</ul>` : `<p class="bd-hint">${esc(L("noModels"))}</p>`}
  </section>`;
}
