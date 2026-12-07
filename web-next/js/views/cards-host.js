/**
 * The print host: the static #print-host section in index.html holds the
 * elements the kept print renderers draw into (print.js, warband.js). They
 * look their ids up once, at import, so those elements are never re-rendered.
 * This module owns what the Roster and Cards screens share: the print
 * options on this device, the body classes the printed pages' CSS reads, the
 * lazy fill of card sheets and the print call itself.
 *
 * Printed output is the old renderers' output: nothing here draws a page.
 */
import { paper as paperNow, applyPageSize, renderSheetsInto } from "../../../web/js/print.js";
import { initWarband, boxesOn, setBoxesOn } from "../../../web/js/warband.js";
import { normPaper } from "../../../web/js/paper.js";
import { LS } from "../../../web/js/sync/keys.js";
import { localChanged } from "../../../web/js/sync/bus.js";
import { state } from "../../../web/js/state.js";

const $ = (id) => document.getElementById(id);
const flag = (k) => { try { return localStorage.getItem(k) === "1"; } catch { return false; } };
const setFlag = (k, v) => { try { localStorage.setItem(k, v ? "1" : "0"); } catch {} };

export const paper = paperNow;
export const ink = () => flag(LS.saveInk);
export const skip = () => flag(LS.rosterSkip);
export { boxesOn };
export const setPaper = (p) => { try { localStorage.setItem(LS.paper, normPaper(p)); } catch {} };
export const setInk = (on) => setFlag(LS.saveInk, on);
export const setSkip = (on) => { setFlag(LS.rosterSkip, on); localChanged("prefs"); };
export const setBoxes = setBoxesOn;

/** The queue's layout options, for this session (as the old checkboxes were). */
export const Q = { gap: false, backs: false, need: false };

/** Body classes and the mirrors print.js reads; call before any draw. */
export function syncChrome() {
  const p = paper();
  document.body.classList.toggle("paper-letter", p === "letter");
  document.body.classList.toggle("saveink", ink());
  $("ink-toggle").checked = ink();
  $("bleed-toggle").checked = Q.gap;
  $("backs-toggle").checked = Q.backs;
  $("need-toggle").checked = Q.need;
  applyPageSize(p);
}

/** Which one part of the host shows: wb-pages | wb-compact | roster-sheets | sheets-wrap. */
export function showPart(id) {
  for (const p of ["wb-pages", "wb-compact", "roster-sheets", "sheets-wrap"]) $(p).hidden = p !== id;
}

/* ---- card sheets, filled lazily ---------------------------------------------
 * print.js lays the sheets out whole. Its markup is built detached and the
 * sheets go in with empty card cells; a sheet's cards are put in when it nears
 * the viewport, and the rest fill in idle time, so the art is never fetched on
 * a route that doesn't show it and all of it is in before anything prints. */
let io = null;
let idleHandle = 0;
const pending = new Set();

function fillSheet(sh) {
  if (!pending.delete(sh)) return;
  io?.unobserve(sh);
  const cards = sh.querySelectorAll(":scope > .card");
  cards.forEach((c, i) => { if (sh._html[i]) c.innerHTML = sh._html[i]; });
  sh._html = null;
}
const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 600 }) : setTimeout(fn, 60));
function drip() {
  idleHandle = 0;
  const next = pending.values().next().value;
  if (!next) return;
  fillSheet(next);
  if (pending.size) idleHandle = idle(drip);
}

/** Put every pending sheet in; true when anything was pending. */
export function ensureAll() {
  const any = pending.size > 0;
  for (const sh of [...pending]) fillSheet(sh);
  return any;
}

let lastKey = new Map();
/** Lay `list` out in `wrap` (print.js's markup), unless the same layout is already there. */
export function fillSheets(wrap, list) {
  const key = JSON.stringify([list.map(q => [q.key, q.row?.name, q.override]), ink(), Q.gap, Q.backs, paper(), state.lang]);
  if (lastKey.get(wrap.id) === key && wrap.children.length) return;
  lastKey.set(wrap.id, key);
  for (const sh of [...pending]) if (wrap.contains(sh)) pending.delete(sh);
  io ??= new IntersectionObserver((es) => es.forEach(e => e.isIntersecting && fillSheet(e.target)), { rootMargin: "900px 0px" });
  wrap.innerHTML = "";
  if (!list.length) return;
  syncChrome();
  const tmp = document.createElement("template");
  const div = document.createElement("div");
  renderSheetsInto(div, list);
  tmp.content.append(...div.children);
  const sheets = [...tmp.content.children];
  for (const sh of sheets) {
    const cards = [...sh.querySelectorAll(":scope > .card")];
    sh._html = cards.map(c => c.innerHTML);
    cards.forEach(c => { c.innerHTML = ""; });
    pending.add(sh);
  }
  wrap.append(...sheets);
  for (const sh of sheets) {
    const r = sh.getBoundingClientRect();
    if (r.top < innerHeight + 900 && r.bottom > -900) fillSheet(sh); else io.observe(sh);
  }
  if (pending.size && !idleHandle) idleHandle = idle(drip);
}

/** Forget the cached layouts (the data behind them changed). */
export const forgetSheets = () => lastKey.clear();

/* ---- printing ---------------------------------------------------------------- */

initWarband();   // takes printing-warband off the body after the dialog
addEventListener("beforeprint", () => {
  document.body.classList.toggle("printing-warband", document.body.dataset.view === "roster");
  applyPageSize(paper());
  ensureAll();
});

const frames = (n) => new Promise(r => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });

/** Print what the host shows: every sheet in, then the dialog on a later frame. */
export async function printNow() {
  syncChrome();
  const late = ensureAll();
  document.body.classList.toggle("printing-warband", document.body.dataset.view === "roster");
  await document.fonts?.ready;
  await frames(2);
  if (late) await new Promise(r => setTimeout(r, 400));
  window.print();
}
