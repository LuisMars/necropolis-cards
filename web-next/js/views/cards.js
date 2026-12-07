/**
 * Cards: the Library (#cards) and the Print queue (#cards/queue), plus the
 * one "print" action for every route. Logic from web/js/library.js and the
 * private parts of web/js/print.js (queue editing, mark as printed); the
 * sheets themselves are print.js's, drawn into the static #print-host.
 */
import { esc, act, btn, ib, seg, check, field, note, stepper, toast, openDialog, confirmBox } from "../ui.js";
import { t, tn, addWords, lang } from "../words.js";
import { working, cat, go, render as redraw, route, ctx } from "../app.js";
import { openPicker } from "./picker.js";
import { printOptions, blocked as rosterBlocked } from "./roster.js";
import * as H from "./cards-host.js";
import { state, saveQueue, savePrinted, printedCount, addPrinted, cardId } from "../../../web/js/state.js";
import { renderCardSvg } from "../../../web/js/templates.js";
import { stillNeeded, sheetCount } from "../../../web/js/print.js";
import { payloadCards } from "../../../web/js/import.js";
import { toAppJson } from "../../../web/js/builder/appjson.js";
import { pickField } from "../../../web/js/i18n.js";
import { foldText } from "../../../web/js/util.js";
import { label as msg, plural, categoryTitle } from "../../../web/js/builder/messages.js";

addWords({
  cdAdd:        ["Add to queue", "Añadir a la cola"],
  cdInQueue:    ["In queue", "En la cola"],
  cdOwned:      ["Owned", "Que tengo"],
  cdCopies:     ["Copies", "Copias"],
  cdEdit:       ["Edit card text", "Editar el texto de la carta"],
  cdEditTitle:  ["Edit {name}", "Editar {name}"],
  cdDone:       ["Done", "Hecho"],
  cdBanner:     ["Banner title", "Título de la cabecera"],
  cdCategory:   ["Category", "Categoría"],
  cdShow:       ["Show {name}", "Mostrar {name}"],
  cdNoMatch:    ["No card matches.", "Ninguna carta coincide."],
  cdOpenLib:    ["Open the Library", "Abrir la Biblioteca"],
  cdMarked:     ["Marked {n} cards as printed", "Marcadas {n} cartas como impresas"],
  cdCleared:    ["Queue cleared", "Cola vaciada"],
  cdRemoved:    ["Removed {name}", "Quitada {name}"],
  cdAlready:    ["Every card of this gathering is already in the queue.", "Todas las cartas de este Séquito ya están en la cola."],
  cdQueueLeft:  ["Removed {n} cards from the queue", "Quitadas {n} cartas de la cola"],
  cdLibView:    ["Cards view", "Vista de cartas"],
  cdPage:       ["Page {p} of {n}", "Página {p} de {n}"],
  cdPrev:       ["Previous page", "Página anterior"],
  cdNext:       ["Next page", "Página siguiente"],
  cdOpenQueue:  ["Print queue ({n})", "Cola de impresión ({n})"],
  cdAddAllAsk:  ["Add all {n} cards in view to the print queue?", "¿Añadir las {n} cartas de la vista a la cola de impresión?"],
  cdAddAllOk:   ["Add {n} cards", "Añadir {n} cartas"],
  cdPickHint:   ["Select cards to add them to the print queue.", "Elige cartas para añadirlas a la cola de impresión."],
  cdSelected:   ["{n} card selected|{n} cards selected", "{n} carta elegida|{n} cartas elegidas"],
  cdNeedLine:   ["need {n}", "falta {n}|faltan {n}"],
});

const PROFILE = new Set(["leader", "minion", "sellsword"]);
const LONG = new Set(["special_rules", "effect", "flavor", "body", "armaments", "special"]);

/* ---- shared helpers --------------------------------------------------------- */

const cats = () => state.bundle?.categories || {};
const nameOf = (row) => pickField(row, "name", lang()) || row.name || t("unnamed");
const catTitle = (key) => categoryTitle("cat", key, cats()[key]?.title || key, lang());
const sameCard = (a, b) => a.key === b.key && (a.row?.name || "") === (b.row?.name || "") && JSON.stringify(a.override || null) === JSON.stringify(b.override || null);
const queuedCount = (key, name) => state.queue.filter(q => q.key === key && (q.row?.name || "") === (name || "")).length;
const queueLabel = (q) => { const o = q.override || {}; return o.header || o.name || nameOf(q.row); };

/** Remember the queue so a toast can put it back. */
const snap = () => structuredClone(state.queue);
const restoreQueue = (s) => () => { state.queue = s; saveQueue(); H.forgetSheets(); redraw(); };
const view = (c) => seg("cd-view", [{ value: "library", label: t("library") }, { value: "queue", label: t("printQueue") }], c.route.view, { label: t("cdLibView"), cls: "cd-views" });

export function render(c) { return c.route.view === "queue" ? queueView(c) : libraryView(c); }

/* ---- Library ----------------------------------------------------------------- */

const LIB = { q: "", cat: "all", page: 0, refocus: null, sel: new Set() };
const PER_PAGE = 20;
const artCache = new Map();

function libRows() {
  const q = foldText(LIB.q.trim());
  const out = [];
  for (const [key, c] of Object.entries(cats())) {
    if (LIB.cat !== "all" && key !== LIB.cat) continue;
    (c.rows || []).forEach((row, i) => {
      if (q && !foldText(`${row.name || ""} ${row.name_es || ""}`).includes(q)) return;
      out.push({ key, i, row });
    });
  }
  return out;
}

const selKey = (k, i) => `${k}|${i}`;
/** Small badges under a tile name: copies in the queue and copies owned. */
function tileMeta(it) {
  const n = queuedCount(it.key, it.row.name), own = printedCount(it.key, it.row.name);
  const bits = [];
  if (n) bits.push(`<span class="cd-bd">${esc(t("cdInQueue"))} ${n}</span>`);
  if (own) bits.push(`<span class="cd-bd">${esc(t("cdOwned"))} ${own}</span>`);
  return bits.join("");
}

function gridHtml(rows) {
  if (!rows.length) return `<li class="cd-none muted">${esc(t("cdNoMatch"))}</li>`;
  let last = "";
  return rows.map(it => {
    const head = it.key !== last ? `<li class="cd-grp" role="presentation"><h2>${esc(catTitle(it.key))}</h2></li>` : "";
    last = it.key;
    return head + tile(it);
  }).join("");
}
function tile(it) {
  const on = LIB.sel.has(selKey(it.key, it.i));
  const nm = nameOf(it.row);
  return `<li class="cd-tile" data-k="${esc(it.key)}" data-i="${it.i}">` +
    `<button type="button" class="cd-pick fr${on ? " on" : ""}" ${act("cd-sel", { k: it.key, i: it.i })} aria-pressed="${on}" aria-label="${esc(nm)}">` +
    `<span class="cd-art" data-k="${esc(it.key)}" data-i="${it.i}" aria-hidden="true"><span class="cd-ph"><b>${esc(nm)}</b><small>${esc(catTitle(it.key))}</small></span></span>` +
    `<span class="cd-cap"><span class="cd-nm">${esc(nm)}</span>${tileMeta(it)}</span></button></li>`;
}

function selectBar() {
  const n = LIB.sel.size;
  if (!n) return `<div class="cd-sel" id="cd-selbar"><p class="muted">${esc(t("cdPickHint"))}</p></div>`;
  return `<div class="cd-sel" id="cd-selbar"><p class="num" aria-live="polite">${esc(tn("cdSelected", n))}</p>
    <div class="cd-bar-go">${btn("cd-addsel", t("cdAdd"), { kind: state.queue.length ? "line" : "primary", ic: "plus" })}${btn("cd-clearsel", t("clear"), { kind: "line" })}</div></div>`;
}

function libraryView(c) {
  const all = libRows();
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  LIB.page = Math.min(Math.max(0, LIB.page), pages - 1);
  const rows = all.slice(LIB.page * PER_PAGE, (LIB.page + 1) * PER_PAGE);
  const inQ = all.filter(it => queuedCount(it.key, it.row.name)).length;
  const cname = LIB.cat === "all" ? t("libAllCats") : catTitle(LIB.cat);
  return `<h1 class="cd-h1">${esc(t("cards"))}</h1>${view(c)}
    <div class="cd-tools">
      ${field("cd-search", t("libFilter"), LIB.q, { type: "search", hideLabel: true, ph: t("libFilter"), cls: "search" })}
      <div class="cd-catwrap"><p class="cd-lbl">${esc(t("cdCategory"))}</p>${btn("cd-cat", cname, { kind: "line", ic: "chevrons-up-down", attrs: 'aria-haspopup="dialog"' })}</div>
    </div>
    <div class="cd-bar"><p class="cd-count num" aria-live="polite">${esc(plural("libCount", all.length, lang()))}${inQ ? ` · ${esc(plural("libInQueue", inQ, lang()))}` : ""}</p>
      <div class="cd-bar-go">${state.queue.length ? btn("cd-lq", t("cdOpenQueue", { n: state.queue.length }), { kind: "primary", ic: "printer" }) : ""}
      ${btn("cd-all", plural("libAddAll", all.length, lang()), { kind: "line", ic: "plus", disabled: !all.length })}</div></div>
    ${pager(pages, "top")}<ul class="cd-grid" id="cd-grid">${gridHtml(rows)}</ul>${pager(pages, "bottom")}${selectBar()}`;
}

function pager(pages, pos) {
  if (pages < 2) return "";
  return `<nav class="cd-pager ${pos}" aria-label="${esc(t("cdLibView"))}">${btn("cd-pg", t("cdPrev"), { kind: "line", args: { by: -1 }, disabled: LIB.page === 0 })}
    <p class="num" aria-live="polite">${esc(t("cdPage", { p: LIB.page + 1, n: pages }))}</p>
    ${btn("cd-pg", t("cdNext"), { kind: "line", args: { by: 1 }, disabled: LIB.page >= pages - 1 })}</nav>`;
}

let artIO = null, artTimer = 0;
function artHtml(k, i) {
  const key = `${k}|${i}|${lang()}`;
  let h = artCache.get(key);
  if (h == null) { h = renderCardSvg({ key: k, row: cats()[k].rows[i], override: null }); artCache.set(key, h); }
  return h;
}
function fillArt(el) {
  if (el.dataset.done) return;
  el.dataset.done = "1";
  artIO?.unobserve(el);
  el.innerHTML = artHtml(el.dataset.k, +el.dataset.i);
}
/** Near-viewport tiles first (observer), then the rest of the page in small idle batches, so a
 *  full-page capture or a fast scroll never meets an empty tile. body[data-lib-ready] says all are drawn. */
function lazyArt() {
  artIO?.disconnect(); clearTimeout(artTimer);
  delete document.body.dataset.libReady;
  artIO = new IntersectionObserver((es) => es.forEach(e => e.isIntersecting && fillArt(e.target)), { rootMargin: "700px 0px" });
  const all = [...document.querySelectorAll("#cd-grid .cd-art")];
  const rest = [];
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (artCache.has(`${el.dataset.k}|${el.dataset.i}|${lang()}`) || r.top < innerHeight + 700 && r.bottom > -700) fillArt(el); else { artIO.observe(el); rest.push(el); }
  }
  const step = () => {
    const next = rest.splice(0, 3);
    next.forEach(fillArt);
    if (rest.length) artTimer = setTimeout(step, 30); else document.body.dataset.libReady = "1";
  };
  if (rest.length) artTimer = setTimeout(step, 60); else document.body.dataset.libReady = "1";
}

/** After a tile's control changed: draw again, then put focus back on that tile if it was lost. */
function touch(k, i) { LIB.refocus = { k, i }; redraw(); }

/* ---- Print queue -------------------------------------------------------------- */

/** The queue as rows: runs of identical neighbours, so order is the print order. */
function runs() {
  const out = [];
  state.queue.forEach((q, i) => {
    const last = out[out.length - 1];
    if (last && sameCard(last.q, q)) last.n++; else out.push({ q, i, n: 1 });
  });
  return out;
}
const runAt = (i) => runs().find(r => r.i === i);
const toPrint = () => (H.Q.need ? stillNeeded(state.queue) : state.queue.slice());

function queueRow(r) {
  const { q, i, n } = r;
  const nm = queueLabel(q);
  const own = printedCount(q.key, q.row?.name);
  return `<li class="cd-qrow">
    <div class="cd-qn"><span class="cd-cat">${esc(catTitle(q.key))}</span><b>${esc(nm)}</b></div>
    <div class="cd-qc"><span class="cd-l">${esc(t("cdCopies"))}</span>${stepper("cd-copies", n, { label: `${nm}: ${t("cdCopies")}`, min: 1, args: { i } })}</div>
    <div class="cd-qc"><span class="cd-l">${esc(t("cdOwned"))}</span>${stepper("cd-own-q", own, { label: `${nm}: ${t("cdOwned")}`, args: { i } })}</div>
    <div class="cd-qa">${ib("cd-edit", "pencil", `${t("cdEdit")}: ${nm}`, { args: { i } })}${ib("cd-rm", "x", t("removeItem", { item: nm }), { args: { i } })}</div>
  </li>`;
}

function queueView(c) {
  const head = `<h1 class="cd-h1">${esc(t("cards"))}</h1>${view(c)}`;
  if (!state.queue.length) {
    return head + `<div class="cd-empty">${note(t("queueIsEmpty"), "info")}${btn("cd-lib", t("cdOpenLib"), { kind: "primary", ic: "library" })}</div>`;
  }
  const list = toPrint();
  const sheets = sheetCount(list.length);
  const sum = list.length
    ? `${plural("sheetsN", sheets, lang())} · ${plural("cardsN", list.length, lang())}` +
      (H.Q.need ? ` ${plural("stillNeededOf", list.length, lang(), { q: state.queue.length })}` : "") + (H.Q.backs ? ` ${t("frontsBacks")}` : "")
    : t(!state.queue.length ? "previewEmpty" : "nothingLeft");
  const extra = check("cd-gap", t("optGap"), H.Q.gap) + check("cd-backs", t("optBacks"), H.Q.backs) + check("cd-need", t("optNeed"), H.Q.need);
  return head + `<p class="cd-sum num" aria-live="polite">${esc(sum)}</p>
    <div class="cd-go">${btn("print", `${t("printVerb")} ${plural("printCardsN", list.length, lang())}`, { kind: "primary", ic: "printer", disabled: !list.length })}
      ${btn("cd-mark", t("markPrinted"), { kind: "line", ic: "check", disabled: !list.length })}
      ${btn("cd-clear", t("clearQueue"), { kind: "line", ic: "trash-2" })}</div>
    ${printOptions({ extra })}
    <ul class="cd-qlist">${runs().map(queueRow).join("")}</ul>`;
}

export function after(c) {
  if (c.route.view === "library") {
    H.showPart(""); lazyArt(); bindSearch();
    const f = LIB.refocus; LIB.refocus = null;
    if (f && (!document.activeElement || document.activeElement === document.body)) document.querySelector(`.cd-tile[data-k="${CSS.escape(f.k)}"][data-i="${f.i}"] .cd-pick`)?.focus({ preventScroll: true });
    return;
  }
  H.syncChrome();
  if (!state.queue.length) { H.showPart(""); return; }
  H.showPart("sheets-wrap");
  const list = toPrint();
  const wrap = document.getElementById("sheets-wrap");
  if (list.length) H.fillSheets(wrap, list); else wrap.innerHTML = "";
}

function bindSearch() {
  const inp = document.querySelector(".cd-tools input");
  inp?.addEventListener("input", () => { LIB.q = inp.value; LIB.page = 0; redraw(); });
}

/* ---- queue editing ------------------------------------------------------------- */

function templateFields(stem) {
  const tpl = state.templates[stem] || "";
  const found = new Set();
  for (const m of tpl.matchAll(/\{\{(\w+)\}\}/g)) found.add(m[1].toLowerCase());
  for (const m of tpl.matchAll(/BODY_BLOCK:\s*(\w+)/g)) found.add(m[1].toLowerCase());
  found.delete("sigil");
  return [...found];
}

function area(name, label, value, args) {
  const id = `f-${name}-${Object.values(args).join("-")}`.replace(/[^\w-]/g, "_");
  return `<div class="fld"><label class="lbl" for="${id}">${esc(label)}</label><span class="box fr"><textarea id="${id}" rows="3" ${act(name, args)}>${esc(value)}</textarea></span></div>`;
}

function openEdit(i, opener) {
  const r = runAt(+i);
  if (!r) return;
  const { q } = r;
  const stem = cats()[q.key]?.template || "";
  const fields = templateFields(stem);
  const val = (k) => (q.override && q.override[k] != null ? q.override[k] : (q.row[k] ?? ""));
  const one = (k) => {
    const lab = msg(`field-${k}`, lang()).replace(/^field-/, "").replace(/_/g, " ");
    return LONG.has(k) ? area("cd-ov", lab, String(val(k)), { i, f: k }) : field("cd-ov", lab, String(val(k)), { args: { i, f: k } });
  };
  const body = (PROFILE.has(stem) ? field("cd-ov", t("cdBanner"), q.override?.header || "", { args: { i, f: "header" }, ph: t("bannerDefault") }) : "") + fields.map(one).join("");
  openDialog({
    id: "cd-edit", title: t("cdEditTitle", { name: nameOf(q.row) }), body: `<div class="cd-form">${body}</div>`,
    foot: btn("dlg-close", t("cdDone"), { kind: "primary", args: { dlg: "cd-edit" } }), opener, cls: "sheetlike",
  });
}

function markRunPrinted() {
  const list = toPrint();
  if (!list.length) return;
  const before = structuredClone(state.printed);
  const counts = Object.create(null);
  for (const q of list) { const id = cardId(q.key, q.row?.name); counts[id] = (counts[id] || 0) + 1; }
  const done = new Set();
  for (const q of list) {
    const id = cardId(q.key, q.row?.name);
    if (done.has(id)) continue;
    done.add(id);
    addPrinted(q.key, q.row?.name, counts[id]);
  }
  toast(t("cdMarked", { n: list.length }), { action: t("undo"), onAction: () => { state.printed = before; savePrinted(); redraw(); } });
  redraw();
}

/* ---- the gathering's cards, for the Edit gathering dialog ------------------------ */

const qk = (e) => `${e.key}|${e.row?.name ?? ""}`;
/** The gathering's cards against the queue: which copies are missing from it. */
export function queueState(g = working()) {
  if (!g || !cat()) return { cards: [], missing: [], all: false };
  const cards = payloadCards(toAppJson(g, cat()));
  const have = new Map();
  for (const e of state.queue) have.set(qk(e), (have.get(qk(e)) || 0) + 1);
  const missing = [];
  for (const c of cards) { const k = qk(c), n = have.get(k) || 0; if (n) have.set(k, n - 1); else missing.push(c); }
  return { cards, missing, all: cards.length > 0 && !missing.length };
}

/* ---- actions ---------------------------------------------------------------------- */

export const actions = {
  "cd-view": (d) => go(d.value === "queue" ? "cards/queue" : "cards"),
  "cd-lib": () => go("cards"),
  "cd-lq": () => go("cards/queue"),
  "cd-pg": (d) => { LIB.page += +d.by; redraw(); document.getElementById("cd-grid")?.scrollIntoView({ block: "start" }); },
  "cd-cat": (_, el) => {
    const groups = state.bundle.groups || [];
    const rows = [{ value: "all", name: t("libAllCats"), group: "", meta: plural("libCount", Object.values(cats()).reduce((n, c) => n + (c.rows || []).length, 0), lang()), current: LIB.cat === "all" }];
    for (const g of groups) for (const it of g.items) {
      const n = (cats()[it.key]?.rows || []).length;
      if (n) rows.push({ value: it.key, name: categoryTitle("cat", it.key, it.title, lang()), group: categoryTitle("group", g.title, g.title, lang()), meta: plural("libCount", n, lang()), current: LIB.cat === it.key });
    }
    openPicker({ title: t("cdCategory"), rows, confirmLabel: (r) => t("cdShow", { name: r.name }), onConfirm: (v) => { LIB.cat = v; LIB.page = 0; redraw(); } }, el);
  },
  "cd-sel": (d) => { const k = selKey(d.k, d.i); if (!LIB.sel.delete(k)) LIB.sel.add(k); touch(d.k, +d.i); },
  "cd-clearsel": () => { LIB.sel.clear(); redraw(); },
  "cd-addsel": () => {
    const picks = [...LIB.sel].map(x => { const [k, i] = x.split("|"); const row = cats()[k]?.rows[+i]; return row && { key: k, row, override: null }; }).filter(Boolean);
    if (!picks.length) return;
    const before = snap();
    state.queue.push(...picks);
    saveQueue();
    LIB.sel.clear();
    toast(plural("cardsAddedN", picks.length, lang()), { action: t("undo"), onAction: restoreQueue(before) });
    redraw();
  },
  "cd-all": async () => {
    const rows = libRows();
    if (!rows.length) return;
    if (rows.length > 20 && !await confirmBox(t("cdAddAllAsk", { n: rows.length }), { ok: t("cdAddAllOk", { n: rows.length }), title: t("cdAdd") })) return;
    const before = snap();
    for (const it of rows) state.queue.push({ key: it.key, row: it.row, override: null });
    saveQueue();
    toast(plural("cardsAddedN", rows.length, lang()), { action: t("undo"), onAction: restoreQueue(before) });
    redraw();
  },
  "cd-copies": (d) => {
    const r = runAt(+d.i);
    if (!r) return;
    if (+d.by > 0) state.queue.splice(r.i + r.n, 0, structuredClone(r.q));
    else if (r.n > 1) state.queue.splice(r.i + r.n - 1, 1);
    saveQueue(); H.forgetSheets(); redraw();
  },
  "cd-own-q": (d) => { const r = runAt(+d.i); if (!r) return; addPrinted(r.q.key, r.q.row?.name, +d.by); redraw(); },
  "cd-rm": (d) => {
    const r = runAt(+d.i);
    if (!r) return;
    const before = snap();
    state.queue.splice(r.i, r.n);
    saveQueue();
    toast(t("cdRemoved", { name: queueLabel(r.q) }), { action: t("undo"), onAction: restoreQueue(before) });
    redraw();
  },
  "cd-edit": (d, el) => openEdit(d.i, el),
  "cd-mark": () => markRunPrinted(),
  "cd-clear": async () => {
    const n = state.queue.length;
    if (!n) return;
    if (!await confirmBox(plural("confirmClear", n, lang()), { ok: t("clear"), danger: true, title: t("clearQueue") })) return;
    const before = snap();
    state.queue = [];
    saveQueue();
    toast(t("cdCleared"), { action: t("undo"), onAction: restoreQueue(before) });
    redraw();
  },
  /** Add this gathering's cards the queue lacks (never doubles). For the Edit gathering dialog. */
  "queue-cards": () => {
    const q = queueState();
    if (!q.cards.length) return;
    if (q.all) { toast(t("cdAlready")); return; }
    const before = snap();
    state.queue.push(...q.missing);
    saveQueue();
    toast(plural("cardsAddedN", q.missing.length, lang()), { action: t("undo"), onAction: restoreQueue(before) });
    redraw();
  },
  /** Take this gathering's cards out of the queue again (one copy per card). */
  "unqueue-cards": () => {
    const q = queueState();
    const before = snap();
    for (const c of q.cards) { const i = state.queue.findIndex(e => qk(e) === qk(c)); if (i >= 0) state.queue.splice(i, 1); }
    saveQueue();
    toast(t("cdQueueLeft", { n: q.cards.length }), { action: t("undo"), onAction: restoreQueue(before) });
    redraw();
  },
  /** Print what this route shows (Roster pages, the queue); from elsewhere, go there first. */
  print: async () => {
    const r = route();
    if (r.dest === "gatherings") {
      if (!working()) { toast(t("noGatheringToPrint")); return; }
      if (r.view !== "roster") go("gatherings/roster");
      const why = rosterBlocked(ctx());
      if (why) { toast(why); return; }
      return H.printNow();
    }
    if (r.view !== "queue") go("cards/queue");
    if (!state.queue.length) { toast(t("queueEmpty")); return; }
    if (!toPrint().length) { toast(t("allPrinted")); return; }
    return H.printNow();
  },
};

export const inputs = {
  "cd-search": (v) => { LIB.q = v; LIB.page = 0; redraw(); },
  "cd-gap": (v) => { H.Q.gap = v; redraw(); },
  "cd-backs": (v) => { H.Q.backs = v; redraw(); },
  "cd-need": (v) => { H.Q.need = v; redraw(); },
  "cd-ov": (v, d) => {
    const r = runAt(+d.i);
    if (!r) return;
    for (let j = r.i; j < r.i + r.n; j++) {
      const q = state.queue[j];
      q.override = q.override || {};
      if (v === "" || v == null) delete q.override[d.f]; else q.override[d.f] = v;
      if (!Object.keys(q.override).length) q.override = null;
    }
    saveQueue();
    redraw();
  },
};
