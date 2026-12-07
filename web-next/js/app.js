/**
 * web-next: boot, state, the edit pipeline, routing, the header and the one
 * action table. Views are pure functions in views/*.js that return HTML; the
 * page is re-rendered whole after every change and focus is put back by
 * `data-fk`. The engine is imported from web/js unchanged.
 */
import { state, loadQueue, loadPrinted, loadLang, saveLang, loadWarband } from "../../web/js/state.js";
import { loadBundle } from "../../web/js/data.js";
import { loadFonts } from "./fonts.js";
import { store, drafts } from "../../web/js/gatherings.js";
import { evaluate, applyForcedAffinities, lockMana } from "../../web/js/builder/rules.js";
import { ensureCampaign } from "../../web/js/builder/campaign.js";
import { pushUndo, popUndo, canUndo, rebaseUndo } from "../../web/js/builder/undo.js";
import { label, describeAffinityChanges } from "../../web/js/builder/messages.js";
import { onLocalChange } from "../../web/js/sync/bus.js";
import { esc, toast, closeMenu, hideToast } from "./ui.js";
import { t, tn, lang } from "./words.js";
import { header, probsPanel } from "./views/header.js";
import * as build from "./views/build.js";
import * as campaign from "./views/campaign.js";
import * as play from "./views/play.js";
import * as roster from "./views/roster.js";
import * as cards from "./views/cards.js";
import * as settings from "./views/settings.js";

/* ---- state ---------------------------------------------------------------- */

export const S = {
  route: "gatherings",
  open: new Set(),        // uids of unfolded models (this device, this session)
  probs: false,           // problems panel open
  ready: false,
};
export const cat = () => state.catalog;

const ROUTES = {
  "gatherings": { dest: "gatherings", view: "build" },
  "gatherings/campaign": { dest: "gatherings", view: "campaign" },
  "gatherings/play": { dest: "gatherings", view: "play" },
  "gatherings/roster": { dest: "gatherings", view: "roster", part: "sheet" },
  "gatherings/roster/list": { dest: "gatherings", view: "roster", part: "list" },
  "gatherings/roster/cards": { dest: "gatherings", view: "roster", part: "cards" },
  "cards": { dest: "cards", view: "library" },
  "cards/queue": { dest: "cards", view: "queue" },
};
export const route = () => ROUTES[S.route] || ROUTES.gatherings;
const LS_ROUTE = "necropolis-ui-route-v1";

/** Screens other than Build register here: { render(ctx) → html, head?(ctx) → html }. */
export const screens = { build, campaign, play, roster, library: cards, queue: cards, settings };

/* ---- the working gathering ------------------------------------------------ */

/** The gathering on screen, with forced keywords and locked mana shown
 *  corrected (on a copy: nothing stored changes until the player edits). */
export function working() {
  const g = store.current();
  if (!g || !cat()) return g;
  const fixed = structuredClone(g);
  const a = applyForcedAffinities(fixed, cat());
  const b = lockMana(fixed, cat());
  return a || b ? fixed : g;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const manaAllowances = (g) => evaluate(g, cat()).models.map(e => e.isLeader ? e.mana : "").join();

/** Why an engine call refused, in words. */
export function failText(err) {
  if (err?.ui) return err.ui;
  if (err?.code) { const s = label(err.code, lang()); if (s !== err.code) return s; }
  return label("actionFailed", lang());
}

/**
 * Every edit: copy, apply, keep the rules' set-up, remember the step for
 * Undo, save, draw. `fn` may return { toast } to say something.
 * Returns false when nothing changed or the engine refused.
 */
export function commit(fn, { act = "" } = {}) {
  const cur = working();
  if (!cur) return false;
  const g = structuredClone(cur);
  let out;
  try {
    const before = manaAllowances(g);
    out = fn(g);
    if (act !== "m-mana") lockMana(g, cat(), { topUp: manaAllowances(g) !== before });
  } catch (err) {
    toast(failText(err));
    render();
    return false;
  }
  const norm = (x) => ensureCampaign(structuredClone(x), cat());
  if (same(norm(g), norm(cur))) { render(); return false; }
  const saved = store.get(cur.id);
  pushUndo(cur.id, cur, saved);
  store.save(g);
  rebaseUndo(cur.id, saved, store.get(cur.id));
  if (out?.affinity?.length) toast(describeAffinityChanges(out.affinity, cat(), lang()), { action: t("undo"), onAction: undo });
  else if (out?.toast) toast(out.toast, out.undo ? { action: t("undo"), onAction: undo } : {});
  render();
  return true;
}

export const undoable = () => { const g = store.current(); return !!g && canUndo(g.id, store.get(g.id)); };

export function undo() {
  const g = store.current();
  if (!g) return;
  const saved = store.get(g.id);
  const prev = popUndo(g.id, saved);
  if (!prev) { toast(t("noUndo")); return; }
  store.save(prev);
  rebaseUndo(g.id, saved, store.get(g.id));
  toast(t("undoneWhat"));
  render();
}

/* ---- routing -------------------------------------------------------------- */

export function go(name) {
  if (!ROUTES[name]) return;
  if (location.hash.slice(1) !== name) history.pushState(null, "", `#${name}`);
  setRoute(name);
}
function setRoute(name) {
  S.route = ROUTES[name] ? name : "gatherings";
  S.probs = false;
  try { localStorage.setItem(LS_ROUTE, S.route); } catch {}
  render();
  scrollTo(0, 0);
}
function startRoute() {
  const h = location.hash.slice(1);
  if (ROUTES[h]) return h;
  if (!store.current()) return "gatherings";     // first visit: the New gathering form
  try { const v = localStorage.getItem(LS_ROUTE); if (ROUTES[v]) return v; } catch {}
  return "gatherings";
}

/* ---- render --------------------------------------------------------------- */

/** The context every view gets. */
export function ctx() {
  const g = cat() ? working() : null;
  const ev = g ? evaluate(g, cat()) : null;
  return { g, ev, route: route(), S, lang: lang() };
}

let rendering = false;
let shownLang = null;
/** One stable live region for the header summary: its node is never replaced, only its text. */
function announce(text) {
  let el = document.getElementById("hdr-live");
  if (!el) {
    el = document.createElement("p");
    el.id = "hdr-live"; el.className = "vh"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
    document.body.append(el);
  }
  if (el.textContent !== text) el.textContent = text;
}
export function render() {
  if (!S.ready || rendering) return;
  rendering = true;
  // A language change: a toast in the old language goes, and so do dialogs drawn in it (Settings redraws itself).
  if (shownLang && shownLang !== lang()) {
    hideToast();
    document.querySelectorAll("dialog[open]:not(#dlg-settings)").forEach(d => d.close("cancel"));
  }
  shownLang = lang();
  const active = document.activeElement;
  const fk = active?.dataset?.fk;
  const sel = active && "selectionStart" in active ? [active.selectionStart, active.selectionEnd] : null;
  const c = ctx();
  const r = c.route;
  document.documentElement.lang = c.lang;
  document.body.dataset.view = r.view;
  const fine = document.querySelector(".fine");
  if (fine) fine.innerHTML = t("fineprint");
  document.getElementById("hdr").innerHTML = header(c);
  announce((document.querySelector("#hdr .hdr-sum")?.innerText || "").replace(/\s*\n+\s*/g, " ").trim());
  const probs = document.getElementById("probs");
  probs.hidden = !(S.probs && c.ev?.warnings.length);
  probs.innerHTML = probs.hidden ? "" : probsPanel(c);
  const sc = (!c.g && r.dest === "gatherings") ? build : (screens[r.view] || null);
  document.getElementById("app").innerHTML = sc ? sc.render(c) : `<p class="muted">${esc(t("later"))}</p>`;
  if (fk) {
    const el = document.querySelector(`[data-fk="${CSS.escape(fk)}"]`);
    if (el && el !== active) {
      el.focus({ preventScroll: true });
      if (sel && "setSelectionRange" in el) try { el.setSelectionRange(...sel); } catch {}
    }
  }
  sc?.after?.(c);
  rendering = false;
}

/* ---- actions -------------------------------------------------------------- */

/** The one action table: data-act → handler(dataset, element, event). Screens add theirs. */
export const A = {
  undo: () => undo(),
  probs: () => { S.probs = !S.probs; render(); if (S.probs) document.querySelector("#probs h2")?.focus(); },
  "probs-close": () => { S.probs = false; render(); document.querySelector('[data-act="probs"]')?.focus(); },
  "dlg-close": (d) => document.getElementById(d.dlg)?.close("cancel"),
  lang: (d) => { state.lang = d.value === "es" ? "es" : "en"; saveLang(); render(); },
};
/** Text inputs and checkboxes: data-act → handler(value, dataset, element), on change. */
export const IN = {};

function wire() {
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el?.closest(".menu")) closeMenu();
    if (S.probs && !e.target.closest("#probs, [data-act='probs']")) { S.probs = false; render(); }
    if (!el || el.disabled || el.getAttribute("aria-disabled") === "true") return;
    if (el.matches("input, textarea")) return;
    const fn = A[el.dataset.act];
    if (fn) {
      e.preventDefault(); fn(el.dataset, el, e);
      // A choice made in the phone menu leaves the menu behind (it must not stay open under the next sheet).
      if (el.closest("#dlg-menu") && el.dataset.act !== "dlg-close") document.getElementById("dlg-menu")?.close("ok");
    }
  });
  document.addEventListener("change", (e) => {
    const el = e.target.closest("[data-act]");
    const fn = el && IN[el.dataset.act];
    if (fn) fn(el.type === "checkbox" ? el.checked : el.value, el.dataset, el);
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && !e.target.closest("input, textarea")) {
      if (undoable()) { e.preventDefault(); undo(); }
    }
    if (e.key === "Escape") {
      if (closeMenu(true)) { e.preventDefault(); return; }
      if (S.probs && !document.querySelector("dialog[open]")) { e.preventDefault(); A["probs-close"](); }
    }
    if (e.key === "Enter" && e.target.matches("input[data-act]") && IN[e.target.dataset.act]) e.target.blur();
  });
  addEventListener("popstate", () => setRoute(location.hash.slice(1)));
  addEventListener("hashchange", () => { if (ROUTES[location.hash.slice(1)]) setRoute(location.hash.slice(1)); });
  // Another tab or a sync pull changed what's stored: draw it.
  onLocalChange?.(() => { if (!rendering) queueMicrotask(render); });
}

/* ---- boot ----------------------------------------------------------------- */

async function start() {
  loadLang(); loadQueue(); loadPrinted(); loadWarband();
  document.documentElement.lang = lang();
  for (const sc of new Set(Object.values(screens))) { Object.assign(A, sc.actions || {}); Object.assign(IN, sc.inputs || {}); }
  wire();
  try {
    await Promise.all([loadFonts(), loadBundle()]);
  } catch (err) {
    document.getElementById("app").innerHTML = `<p class="note prob">${esc(label("loadFailed", lang()))}</p>`;
    console.error(err);
    return;
  }
  // A draft the old app left unsaved becomes the saved copy (web-next saves every edit).
  const cur = store.current();
  const d = cur && drafts.get(cur.id);
  if (d && !same(d, cur)) store.save(d);
  if (cur) drafts.remove(cur.id);
  const shared = location.hash.startsWith("#import=") ? location.hash : null;
  S.route = startRoute();
  history.replaceState(null, "", `#${S.route}`);
  S.ready = true;
  render();
  if (shared) settings.importSharedHash(shared);
}

// Screens register after this module is evaluated (views import app.js).
queueMicrotask(start);
window.NC = { S, state, store, render, go };
