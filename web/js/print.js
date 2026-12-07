/**
 * Print tab — queue manager + A4 sheet preview.
 *
 * The same .sheet markup is used on-screen and in the print dialog;
 * print CSS in styles.css hides the UI chrome and the sheet's
 * page-break-after handles multi-page output cleanly.
 */

import { icon } from "./lucide.js";
import { state, saveQueue, printedCount, addPrinted, cardId } from "./state.js";
import { $, escapeHtml, whenPointerFree } from "./util.js";
import { renderCardSvg } from "./templates.js";
import { label as msg, plural, categoryTitle, fill } from "./builder/messages.js";
import { pickField } from "./i18n.js";
import { confirmDialog } from "./dialog.js";
import { normPaper, pageMm, PAPERS } from "./paper.js";
import { LS } from "./sync/keys.js";

const lang = () => state.lang || "en";
const L = (k) => msg(k, lang());

const $queueList   = $("queue-list");
const $sheetsWrap  = $("sheets-wrap");
const $sheetCount  = $("sheet-count");
const $bleed       = $("bleed-toggle");
const $backs       = $("backs-toggle");
const $needToggle  = $("need-toggle");
const $markPrinted = $("mark-printed-btn");
const $clearBtn    = $("clear-queue-btn-2");
const $printMore   = $("print-more");
const $optsOn      = $("print-opts-on");
const $paper       = $("paper-select");
const $ink         = $("ink-toggle");
const $rosterPaper = $("roster-paper");
const $rosterInk   = $("roster-ink");

const CARDS_PER_SHEET = 9;

/** The chosen paper ("a4" | "letter"), kept on this device. */
export function paper() {
  try { return normPaper(localStorage.getItem(LS.paper)); } catch { return "a4"; }
}
/** Makes the print dialog's page match the paper ("a4" forces A4, for the roster sheet). */
export function applyPageSize(p = paper()) {
  let el = document.getElementById("page-size");
  if (!el) { el = document.createElement("style"); el.id = "page-size"; document.head.appendChild(el); }
  el.textContent = `@media print { @page { size: ${PAPERS[p].css}; margin: 0; } }`;
}

/** Whether cards print without the ink-heavy art, kept on this device. */
function saveInk() {
  try { return localStorage.getItem(LS.saveInk) === "1"; } catch { return false; }
}

let onChangeCb = null;

/** Mirrors the paper onto the body class the roster page CSS reads, and both selects. */
function syncPaper() {
  const p = paper();
  document.body.classList.toggle("paper-letter", p === "letter");
  $paper.value = p;
  $rosterPaper.value = p;
  const el = document.getElementById("wb-check-text");
  if (el) el.textContent = fill(L("checkText"), { paper: p === "letter" ? "Letter" : "A4" });
  applyPageSize(p);
}

export function initPrint({ onChange, onPaper } = {}) {
  onChangeCb = onChange;
  syncPaper();
  for (const sel of [$paper, $rosterPaper]) sel.addEventListener("change", () => {
    try { localStorage.setItem(LS.paper, normPaper(sel.value)); } catch {}
    syncPaper();
    renderPrint();
    if (onPaper) onPaper();
  });
  $ink.checked = saveInk();
  $rosterInk.checked = $ink.checked;
  // The roster sheet and its List view follow the same setting (styles.css, body.saveink).
  const syncInk = () => document.body.classList.toggle("saveink", $ink.checked);
  syncInk();
  for (const box of [$ink, $rosterInk]) box.addEventListener("change", () => {
    $ink.checked = $rosterInk.checked = box.checked;
    try { localStorage.setItem(LS.saveInk, $ink.checked ? "1" : "0"); } catch {}
    syncInk();
    renderPrint();
    if (onPaper) onPaper();   // the roster's Cards sheets follow it too
  });
  $bleed.addEventListener("change", renderPrint);
  $backs.addEventListener("change", renderPrint);
  $needToggle.addEventListener("change", renderPrint);
  $markPrinted.addEventListener("click", markRunPrinted);
  // More menu: closes on acting on a button (not on ticking an option), Escape and an outside tap.
  $printMore.querySelector(".lib-more-panel").addEventListener("click", (e) => {
    if (e.target.closest("button")) $printMore.open = false;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !$printMore.open) return;
    $printMore.open = false;
    $printMore.querySelector("summary").focus();
  });
  document.addEventListener("pointerdown", (e) => {
    if ($printMore.open && !$printMore.contains(e.target)) $printMore.open = false;
  });
  $clearBtn.addEventListener("click", async () => {
    if (!state.queue.length) return;
    if (!await confirmDialog(plural("confirmClear", state.queue.length, lang()), { okLabel: L("clear"), danger: true })) return;
    if (!state.queue.length) return;
    state.queue = [];
    saveQueue();
    renderPrint();
    if (onChangeCb) onChangeCb();
  });
}

/* The cards that will actually print. With "only what I still need" off this
 * is the whole queue; on, it drops the first `printed` copies of each card
 * identity, leaving max(0, queued − printed) — i.e. just the shortfall. */
export function printList() {
  return $needToggle.checked ? stillNeeded(state.queue) : state.queue.slice();
}

/** Drop the copies of each card already in the printed inventory: the
 *  "only what I still need" rule, for any list of cards. */
export function stillNeeded(list) {
  const seen = Object.create(null);
  const out = [];
  for (const q of list) {
    const id = cardId(q.key, q.row?.name);
    const nth = (seen[id] = (seen[id] || 0) + 1);
    if (nth > printedCount(q.key, q.row?.name)) out.push(q);
  }
  return out;
}

/* Add this run's cards to the printed inventory, so next time the same
 * cards count as "already printed". Works in both modes: it bumps printed by
 * exactly what this run lays out. */
function markRunPrinted() {
  const list = printList();
  if (!list.length) return;
  const counts = Object.create(null);
  for (const q of list) counts[cardId(q.key, q.row?.name)] = (counts[cardId(q.key, q.row?.name)] || 0) + 1;
  // Apply per identity once.
  const applied = new Set();
  for (const q of list) {
    const id = cardId(q.key, q.row?.name);
    if (applied.has(id)) continue;
    applied.add(id);
    addPrinted(q.key, q.row?.name, counts[id]);
  }
  renderPrint();
  if (onChangeCb) onChangeCb();
}

export function renderPrint() {
  // An empty queue is one message: no list, no preview, no More menu.
  const none = !state.queue.length;
  const $panel = $("queue-panel"), $msg = $("queue-empty");
  $panel.hidden = none;
  $printMore.hidden = none;
  $msg.hidden = !none;
  $msg.textContent = L("queueIsEmpty");
  renderQueue();
  renderSheets();
}

function renderQueue() {
  $queueList.innerHTML = "";
  if (!state.queue.length) return;
  state.queue.forEach((q, i) => {
    const cat = state.bundle.categories[q.key];
    const ov = q.override || {};
    const label = ov.header || ov.name || pickField(q.row, "name", lang()) || q.row.name || L("unnamed");
    const expanded = state.expanded === i;

    const wrap = document.createElement("div");
    wrap.className = "queue-item-wrap";

    const item = document.createElement("div");
    item.className = "queue-item";
    item.innerHTML = `
      <span class="cat">${escapeHtml(cat ? categoryTitle("cat", q.key, cat.title, lang()) : q.key)}</span>
      <span class="name" contenteditable="true" spellcheck="false" title="${escapeHtml(L("clickRename"))}">${escapeHtml(label)}</span>
      <button title="${escapeHtml(L("editFields"))}" aria-label="${escapeHtml(L("editFields"))}" aria-expanded="${expanded}" class="edit-btn">${icon("pencil")}</button>
      <button title="${escapeHtml(L("moveUp"))}" aria-label="${escapeHtml(L("moveUp"))}"${i === 0 ? " disabled" : ""}>${icon("arrow-up")}</button>
      <button title="${escapeHtml(L("moveDown"))}" aria-label="${escapeHtml(L("moveDown"))}"${i === state.queue.length - 1 ? " disabled" : ""}>${icon("arrow-down")}</button>
      <button title="${escapeHtml(L("remove"))}" aria-label="${escapeHtml(L("remove"))}">${icon("x")}</button>`;
    const nameSpan = item.querySelector(".name");
    const edBtn = item.querySelector(".edit-btn");
    const [, up, dn, rm] = item.querySelectorAll("button");
    up.addEventListener("click", () => move(i, -1));
    dn.addEventListener("click", () => move(i,  1));
    rm.addEventListener("click", () => remove(i));
    edBtn.addEventListener("click", () => {
      state.expanded = expanded ? null : i;
      renderQueue();
    });
    nameSpan.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); nameSpan.blur(); }
      else if (e.key === "Escape") { e.preventDefault(); nameSpan.textContent = label; nameSpan.blur(); }
    });
    nameSpan.addEventListener("blur", () => commitName(i, nameSpan.textContent.trim(), label));
    wrap.appendChild(item);

    if (expanded) wrap.appendChild(renderEditPanel(i));
    $queueList.appendChild(wrap);
  });
}

/* Persist an inline-edited name back to the queue item. For profile cards
 * (leader/minion/sellsword) the banner header is the modelName, stored in
 * `override.header`; everywhere else the banner is the card name, served
 * by the `{{NAME}}` substitution from `override.name`. */
const PROFILE_TEMPLATES = new Set(["leader", "minion", "sellsword"]);

/* Render the per-card edit form for queue item `i`. Every {{KEY}}
 * placeholder in the card's template (plus every BODY_BLOCK key) gets a
 * field. Initial value comes from override > row. Edits write to
 * q.override[key.toLowerCase()] and trigger a re-render. */
const LONG_FIELDS = new Set(["special_rules","effect","flavor","body","armaments","special"]);

function templateFields(stem) {
  const tpl = state.templates[stem] || "";
  const found = new Set();
  for (const m of tpl.matchAll(/\{\{(\w+)\}\}/g))                 found.add(m[1].toLowerCase());
  for (const m of tpl.matchAll(/BODY_BLOCK:\s*(\w+)/g))           found.add(m[1].toLowerCase());
  // Skip purely structural keys handled elsewhere.
  for (const k of ["sigil"]) found.delete(k);
  return [...found];
}

function renderEditPanel(i) {
  const q   = state.queue[i];
  const cat = state.bundle.categories[q.key];
  const stem = cat?.template || "";
  const fields = templateFields(stem);
  const panel = document.createElement("div");
  panel.className = "queue-edit";

  for (const key of fields) {
    const row = document.createElement("div");
    row.className = "queue-edit-row";
    const labelTxt = msg(`field-${key}`, lang()).replace(/^field-/, "").replace(/_/g, " ");
    const value = (q.override && q.override[key] != null)
      ? q.override[key]
      : (q.row[key] ?? "");
    const isLong = LONG_FIELDS.has(key);
    row.innerHTML = `
      <label>${escapeHtml(labelTxt)}</label>
      ${isLong
        ? `<textarea rows="3" data-key="${key}">${escapeHtml(String(value))}</textarea>`
        : `<input type="text" data-key="${key}" value="${escapeHtml(String(value))}">`}`;
    const input = row.querySelector("[data-key]");
    input.addEventListener("input", () => commitField(i, key, input.value));
    panel.appendChild(row);
  }
  // For profile cards, also expose `header` (modelName/banner override) —
  // it's not a {{KEY}} in the template; the renderer swaps it in via a
  // regex on `class="banner-title"`.
  if (PROFILE_TEMPLATES.has(stem)) {
    const headerVal = (q.override && q.override.header) || "";
    const row = document.createElement("div");
    row.className = "queue-edit-row";
    row.innerHTML = `
      <label>${escapeHtml(L("bannerField"))}</label>
      <input type="text" data-key="header" placeholder="${escapeHtml(L("bannerDefault"))}" value="${escapeHtml(headerVal)}">`;
    const input = row.querySelector("[data-key]");
    input.addEventListener("input", () => commitField(i, "header", input.value));
    panel.insertBefore(row, panel.firstChild);
  }
  return panel;
}

function commitField(i, key, value) {
  const q = state.queue[i];
  q.override = q.override || {};
  // Empty string → clear the override so the row's default kicks back in.
  if (value === "" || value == null) delete q.override[key];
  else                                q.override[key] = value;
  saveQueue();
  // Re-render only the print preview; keep the queue list intact so the
  // user's caret position in the field they're typing doesn't jump.
  renderSheets();
  // Also update the queue-item name label live if the relevant field changed.
  if (key === "header" || key === "name") renderQueueLabel(i);
}

function renderQueueLabel(i) {
  const wraps = $queueList.querySelectorAll(".queue-item-wrap");
  const wrap = wraps[i];
  if (!wrap) return;
  const q = state.queue[i];
  const ov = q.override || {};
  const label = ov.header || ov.name || pickField(q.row, "name", lang()) || q.row.name || L("unnamed");
  const nameSpan = wrap.querySelector(".queue-item .name");
  if (nameSpan && nameSpan !== document.activeElement) nameSpan.textContent = label;
}

/* Unchanged, nothing redraws (a redraw on every blur swallowed the click
 * that caused the blur); emptied, the old name comes back. A rename redraws
 * once the pointer is released, so the button being pressed still gets it. */
function commitName(i, next, prev) {
  if (next === prev || !next) { renderQueueLabel(i); return; }   // only the text
  const q = state.queue[i];
  const cat = state.bundle.categories[q.key];
  q.override = q.override || {};
  if (cat && PROFILE_TEMPLATES.has(cat.template)) q.override.header = next;
  else q.override.name = next;
  saveQueue();
  whenPointerFree(renderPrint);
}

function move(i, delta) {
  const j = i + delta;
  if (j < 0 || j >= state.queue.length) return;
  [state.queue[i], state.queue[j]] = [state.queue[j], state.queue[i]];
  saveQueue();
  renderPrint();
}

function remove(i) {
  state.queue.splice(i, 1);
  saveQueue();
  renderPrint();
}

function renderSheets() {
  $sheetsWrap.innerHTML = "";
  // Options that are on stay visible beside the summary while the menu is closed.
  $optsOn.textContent = [[$bleed, "optGap"], [$ink, "optInk"], [$backs, "optBacks"], [$needToggle, "optNeed"]]
    .filter(([el]) => el.checked).map(([, k]) => L(k)).join(" · ");
  document.getElementById("print-check-text").textContent =
    fill(L("checkText"), { paper: paper() === "letter" ? "Letter" : "A4" });
  syncPaper();
  const list = printList();
  const needMode = $needToggle.checked;
  $markPrinted.disabled = list.length === 0;

  if (!list.length) {
    $sheetCount.textContent = plural("sheetsN", 0, lang());
    const e = document.createElement("div");
    e.className = "empty-msg";
    e.textContent = L(!state.queue.length ? "previewEmpty" : "nothingLeft");
    $sheetsWrap.appendChild(e);
    return;
  }
  const totals = sheetCount(list.length);
  $sheetCount.textContent =
    `${plural("sheetsN", totals, lang())} · ${plural("cardsN", list.length, lang())}`
    + (needMode ? ` ${plural("stillNeededOf", list.length, lang(), { q: state.queue.length })}` : "")
    + ($backs.checked ? ` ${L("frontsBacks")}` : "");
  renderSheetsInto($sheetsWrap, list);
  fitSheets($sheetsWrap);
}

/** A4 sheets for `list` with the queue's layout options (cut gap, backs). */
export const sheetCount = (n) => Math.ceil(n / CARDS_PER_SHEET) * ($backs.checked ? 2 : 1);

/**
 * Lay `list` (queue entries: {key, row, override}) out on A4 sheets in
 * `wrap`, nine to a sheet, with the print toolbar's cut gap and card backs.
 * The print queue and the Roster view's Cards part both use it, so the same
 * cards make the same sheets.
 */
export function renderSheetsInto(wrap, list) {
  const cutGap = $bleed.checked;          // checkbox now toggles the cut gap
  const withBacks = $backs.checked;
  const paperClass = paper() === "letter" ? " letter" : "";
  const fronts  = Math.ceil(list.length / CARDS_PER_SHEET);
  const totals  = withBacks ? fronts * 2 : fronts;

  for (let s = 0; s < fronts; s++) {
    // Fronts sheet — 9 cards from the effective print list.
    const sheet = document.createElement("div");
    sheet.className = "sheet" + (cutGap ? " cut-gap" : "") + paperClass;
    const num = document.createElement("div");
    num.className = "sheet-num";
    num.textContent = `${withBacks ? s * 2 + 1 : s + 1}/${totals}`;
    sheet.appendChild(num);
    for (let i = 0; i < CARDS_PER_SHEET; i++) {
      const idx = s * CARDS_PER_SHEET + i;
      const q = list[idx];
      const card = document.createElement("div");
      card.className = "card" + (q ? "" : " empty");
      if (q) card.innerHTML = renderCardSvg(q, { lightInk: $ink.checked });
      sheet.appendChild(card);
    }
    wrap.appendChild(sheet);

    if (!withBacks) continue;

    // Backs sheet — 9 identical card backs in the same 3×3 grid so
    // duplex printing pairs each card with its back. Empty slots are
    // also stamped with a back, since cutting still needs guides.
    const back = document.createElement("div");
    back.className = "sheet" + (cutGap ? " cut-gap" : "") + paperClass;
    const bnum = document.createElement("div");
    bnum.className = "sheet-num";
    bnum.textContent = `${s * 2 + 2}/${totals}`;
    back.appendChild(bnum);
    const backTpl = state.templates["back"];
    const backHtml = backTpl ? backTpl.replace(/<svg\b([^>]*)>/,
      (m, attrs) => `<svg${attrs
        .replace(/\swidth="[^"]*"/g, "")
        .replace(/\sheight="[^"]*"/g, "")} width="100%" height="100%">`)
      : "";
    for (let i = 0; i < CARDS_PER_SHEET; i++) {
      const idx = s * CARDS_PER_SHEET + i;
      const filled = idx < list.length;
      const card = document.createElement("div");
      card.className = "card" + (filled ? "" : " empty");
      if (filled && backHtml) card.innerHTML = backHtml;
      back.appendChild(card);
    }
    wrap.appendChild(back);
  }
}

/* On a phone the A4 preview is scaled to the column (screen only: the print
 * CSS never reads --sheet-zoom, so paper output is unchanged). The roster
 * sheet (#wb-pages) uses it too. */
function fitSheets(wrap) {
  const w = wrap.clientWidth;
  const px = PAPERS[paper()].w * 96 / 25.4;
  wrap.style.setProperty("--sheet-zoom", w ? String(Math.min(1, w / px)) : "1");
}
if (typeof ResizeObserver !== "undefined") {
  const ro = new ResizeObserver(entries => entries.forEach(e => fitSheets(e.target)));
  for (const id of ["sheets-wrap", "roster-sheets", "wb-pages", "wb-compact"]) {
    const el = document.getElementById(id);
    if (el) ro.observe(el);
  }
}
