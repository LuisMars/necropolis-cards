/**
 * Choice controls: what a native <select> becomes. No dropdowns.
 *
 *   import { observeChoices } from "./choice.js";
 *   observeChoices(document);            // enhance now + anything rendered later
 *
 * The <select> stays in the DOM as the source of truth (id, data-*, value,
 * change events), hidden from sight and from assistive tech. A control
 * stands in for it:
 *   - select[data-seg]  a few short choices: a radio row (segmented buttons).
 *   - any other select  a button that opens a dialog with the full list:
 *     search when long, one row per option with its effect line (data-detail),
 *     rows that break a rule last under a heading, each with its reason
 *     (data-reason, or the title of a disabled option).
 * Choosing sets select.value and fires bubbling `input` + `change`, so the
 * delegated data-act handlers work unchanged.
 * Skipped: select[data-native], [multiple], [size].
 */

import { foldText as norm } from "./util.js";
import { icon } from "./lucide.js";
import { state } from "./state.js";
import { label as msg } from "./builder/messages.js";

const SKIP = "[data-native],[multiple],[size]";
const SEARCH_OVER = 8;           // more options than this: a search field
const proto = HTMLSelectElement.prototype;
const VALUE = Object.getOwnPropertyDescriptor(proto, "value");
const INDEX = Object.getOwnPropertyDescriptor(proto, "selectedIndex");
const instances = new WeakMap();
const L = (k) => msg(k, state.lang || "en");
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const optText = (o) => String(o.label || o.text || "").replace(/\s+/g, " ").trim();
const el = (tag, cls, attrs = {}) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

/** Enhance every eligible <select> in `root` (or `root` itself). */
export function enhanceChoices(root = document) {
  const found = [];
  if (root instanceof HTMLSelectElement) found.push(root);
  root.querySelectorAll?.("select").forEach(s => found.push(s));
  for (const s of found) if (!instances.has(s) && !s.matches(SKIP)) enhance(s);
}

/** Enhance now, then keep enhancing what is rendered later. */
export function observeChoices(root = document) {
  enhanceChoices(root);
  const target = root.nodeType === 9 ? root.documentElement : root;
  const mo = new MutationObserver(muts => {
    let removed = false;
    for (const m of muts) {
      for (const n of m.addedNodes) if (n.nodeType === 1) enhanceChoices(n);
      if (m.removedNodes.length) removed = true;
    }
    if (removed) target.querySelectorAll(".nc-select").forEach(w => { if (!w.querySelector(":scope > select")) w.remove(); });
  });
  mo.observe(target, { childList: true, subtree: true });
  return () => mo.disconnect();
}

/** Re-read a select's options and value (automatic; rarely needed). */
export function refreshChoice(select) {
  const inst = instances.get(select);
  if (inst) sync(inst);
}

/* ------------------------------------------------------------------ */

function enhance(select) {
  const seg = select.hasAttribute("data-seg");
  const wrap = el("span", seg ? "nc-select nc-seg" : "nc-select nc-pick");
  const hadFocus = document.activeElement === select;
  select.before(wrap);
  wrap.append(select);
  select.classList.add("nc-select-src");
  select.setAttribute("aria-hidden", "true");
  select.tabIndex = -1;
  const inst = { select, wrap, seg, queued: false, name: "" };
  instances.set(select, inst);
  if (seg) {
    wrap.setAttribute("role", "radiogroup");
    wrap.addEventListener("click", e => {
      const b = e.target.closest("button[role=radio]");
      if (b && !b.disabled) { choose(inst, b.dataset.v); wrap.querySelector(`button[data-v="${CSS.escape(b.dataset.v)}"]`)?.focus(); }
    });
    wrap.addEventListener("keydown", e => segKey(inst, e));
  } else {
    const btn = el("button", "nc-select-trigger", { type: "button", "aria-haspopup": "dialog" });
    if (select.dataset.fid) btn.dataset.fid = select.dataset.fid;
    btn.addEventListener("click", e => { e.preventDefault(); if (!select.disabled) openList(inst); });
    wrap.append(btn);
    inst.btn = btn;
  }
  // Programmatic `select.value = x` fires no event: wrap the setters.
  Object.defineProperty(select, "value", {
    configurable: true, get() { return VALUE.get.call(this); },
    set(v) { VALUE.set.call(this, v); queue(inst); },
  });
  Object.defineProperty(select, "selectedIndex", {
    configurable: true, get() { return INDEX.get.call(this); },
    set(v) { INDEX.set.call(this, v); queue(inst); },
  });
  select.addEventListener("change", () => sync(inst));
  select.addEventListener("focus", () => (inst.btn || wrap.querySelector("button[tabindex='0']"))?.focus());
  new MutationObserver(() => queue(inst)).observe(select, {
    childList: true, subtree: true, characterData: true, attributes: true,
    attributeFilter: ["disabled", "label", "selected", "hidden", "title", "data-reason", "data-detail", "aria-label"],
  });
  sync(inst);
  if (hadFocus) select.dispatchEvent(new Event("focus"));
}

function queue(inst) {
  if (inst.queued) return;
  inst.queued = true;
  queueMicrotask(() => { inst.queued = false; sync(inst); });
}

/** Accessible name: aria-label, <label> text without the control, title. */
function nameOf(inst) {
  const { select } = inst;
  let name = select.getAttribute("aria-label") || "";
  if (!name && select.labels?.length) {
    name = [...select.labels].map(l => {
      const c = l.cloneNode(true);
      c.querySelectorAll("select,.nc-select").forEach(n => n.remove());
      return c.textContent;
    }).join(" ").replace(/\s+/g, " ").trim();
  }
  if (!name) name = select.title || "";
  if (!name && select.options[0]?.value === "") name = optText(select.options[0]);
  return (inst.name = name);
}

/** A first empty option worded as a prompt ("Add a model…") is not a choice. */
function isPrompt(inst, o) {
  if (o.value !== "" || o.index !== 0 || inst.select.hasAttribute("data-clearable")) return false;
  const t = optText(o);
  return /^…|…$/.test(t) || t === inst.name;
}

const reasonOf = (o) => o.dataset.reason || (o.disabled ? o.title : "") || "";
const isOff = (inst) => inst.select.disabled || !!inst.select.closest("fieldset:disabled");

function sync(inst) {
  const { select, wrap } = inst;
  wrap.style.display = select.hidden ? "none" : "";
  const name = nameOf(inst);
  const cur = select.options[INDEX.get.call(select)];
  if (inst.seg) return syncSeg(inst, name, cur);
  const text = cur ? optText(cur) : "";
  const placeholder = !cur || (cur.value === "" && isPrompt(inst, cur));
  inst.btn.textContent = text || " ";
  inst.btn.toggleAttribute("data-placeholder", placeholder);
  inst.btn.setAttribute("aria-label", placeholder ? name || text : `${name ? name + ": " : ""}${text}`);
  inst.btn.disabled = isOff(inst);
}

/* ---------------------------- segmented ----------------------------- */

function syncSeg(inst, name, cur) {
  const { select, wrap } = inst;
  if (name) wrap.setAttribute("aria-label", name);
  wrap.querySelectorAll("button").forEach(b => b.remove());
  const opts = [...select.options].filter(o => o.value !== "" || select.hasAttribute("data-clearable"));
  const on = cur && cur.value !== "" ? cur.value : null;
  const stop = on != null && opts.some(o => o.value === on) ? on : opts.find(o => !o.disabled)?.value;
  for (const o of opts) {
    const b = el("button", "nc-seg-btn", { type: "button", role: "radio", "data-v": o.value });
    b.textContent = optText(o);
    b.setAttribute("aria-checked", String(o.value === on));
    b.tabIndex = o.value === stop ? 0 : -1;
    b.disabled = o.disabled || isOff(inst);
    const why = reasonOf(o);
    if (why) { b.title = why; b.setAttribute("aria-description", why); }
    if (select.dataset.fid && o.value === stop) b.dataset.fid = select.dataset.fid;
    wrap.append(b);
  }
}

function segKey(inst, e) {
  const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  const btns = [...inst.wrap.querySelectorAll("button:not(:disabled)")];
  const i = btns.indexOf(document.activeElement);
  if (i < 0 || !(e.key in keys || e.key === "Home" || e.key === "End")) return;
  e.preventDefault();
  const j = e.key === "Home" ? 0 : e.key === "End" ? btns.length - 1 : (i + keys[e.key] + btns.length) % btns.length;
  const v = btns[j].dataset.v;
  choose(inst, v);
  inst.wrap.querySelector(`button[data-v="${CSS.escape(v)}"]`)?.focus();
}

/** Set the value and say so, as a native select does. */
function choose(inst, v) {
  const { select } = inst;
  if (select.value === v) return;
  VALUE.set.call(select, v);
  select.dispatchEvent(new Event("input", { bubbles: true }));
  select.dispatchEvent(new Event("change", { bubbles: true }));
  sync(inst);
}

/* ------------------------------ list dialog ------------------------- */

let dlg = null;
let ctx = null;

function ensureDialog() {
  if (dlg) return;
  dlg = el("dialog", "bd-picker bd-picker-small nc-choice");
  document.body.append(dlg);
  dlg.addEventListener("click", e => {
    const row = e.target.closest(".bd-picker-row");
    if (row) return pickRow(row);
    if (e.target.closest("[data-close]")) dlg.close();
  });
  dlg.addEventListener("pointerdown", e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("input", e => { if (e.target.matches(".bd-picker-search")) { ctx.q = e.target.value; drawRows(); } });
  dlg.addEventListener("keydown", onKey);
  dlg.addEventListener("close", () => {
    const { inst } = ctx || {};
    ctx = null;
    dlg.innerHTML = "";
    if (!inst) return;
    const back = inst.select.dataset.fid;
    const target = inst.btn?.isConnected ? inst.btn : back ? document.querySelector(`[data-fid="${CSS.escape(back)}"]`) : null;
    target?.focus();
  });
}

function openList(inst) {
  ensureDialog();
  const { select } = inst;
  const items = [...select.options].filter(o => !isPrompt(inst, o)).map(o => ({
    value: o.value, text: optText(o) || L("none"), detail: o.dataset.detail || "",
    group: o.parentElement.tagName === "OPTGROUP" ? o.parentElement.label : "", reason: reasonOf(o), off: o.disabled, cur: o.selected && select.value === o.value,
  }));
  ctx = { inst, items, q: "", active: null };
  const search = items.length > SEARCH_OVER;
  dlg.innerHTML = `<div class="bd-picker-box">
    <header class="bd-picker-head"><h2 id="nc-choice-title">${esc(inst.name || "")}</h2>
      <button type="button" class="secondary bd-picker-x" data-close aria-label="${esc(L("close"))}" title="${esc(L("close"))}">${icon("x")}</button></header>
    ${search ? `<div class="bd-picker-searchbox">${icon("search")}<input type="search" class="bd-picker-search" role="combobox" aria-expanded="true"
        aria-autocomplete="list" aria-controls="nc-choice-list" aria-label="${esc(L("filterOptions"))}" placeholder="${esc(L("filterOptions"))}" autocomplete="off" spellcheck="false"></div>` : ""}
    <div class="bd-picker-list" id="nc-choice-list" role="listbox" aria-labelledby="nc-choice-title"${search ? "" : ' tabindex="0"'}></div>
    <p class="bd-picker-effect" role="status" aria-live="polite"></p>
  </div>`;
  dlg.setAttribute("aria-labelledby", "nc-choice-title");
  drawRows();
  dlg.showModal();
  (dlg.querySelector(".bd-picker-search") || dlg.querySelector(".bd-picker-list")).focus();
}

/** Rows in runs by option group (<optgroup>), each run under its heading. */
function byGroup(items, row) {
  let out = "", last = null;
  for (const i of items) {
    if (i.group && i.group !== last) out += `<div class="bd-picker-group-title" aria-hidden="true">${esc(i.group)}</div>`;
    last = i.group;
    out += row(i);
  }
  return out;
}

/** Rows: what breaks no rule first, in list order; the rest after one heading. */
function drawRows() {
  const q = norm(ctx.q);
  const shown = ctx.items.filter(i => !q || norm(`${i.text} ${i.detail}`).includes(q));
  const legal = shown.filter(i => !i.reason && !i.off);
  const rest = shown.filter(i => i.reason || i.off);
  // One reason every blocked row would repeat is said once above the list.
  const reasons = new Set(rest.map(i => i.reason).filter(Boolean));
  const shared = rest.length > 1 && reasons.size === 1 && rest.every(i => i.reason) ? [...reasons][0] : "";
  let n = 0;
  const row = (i) => {
    const id = `nc-ch-${n++}`;
    const why = i.reason && !shared;
    return `<div class="bd-picker-row nc-choice-row" role="option" id="${id}" data-value="${esc(i.value)}"
        aria-selected="${i.cur}"${i.off ? ' aria-disabled="true"' : ""}${why ? ` aria-describedby="${id}-why"` : shared ? ' aria-describedby="nc-choice-limit"' : ""}>
      <span class="bd-pk-name">${esc(i.text)}</span>
      <span class="bd-pk-cost">${i.cur ? icon("check") : ""}</span>
      ${i.detail ? `<span class="bd-pk-sum">${esc(i.detail)}</span>` : ""}
      ${why ? `<span class="bd-pk-why" id="${id}-why">${icon("triangle-alert")}<span>${esc(i.reason)}</span></span>` : ""}
    </div>`;
  };
  const head = esc(L("breaksRuleHead"));
  const list = dlg.querySelector(".bd-picker-list");
  const note = shared ? `<p class="bd-picker-limit" id="nc-choice-limit" role="status">${icon("triangle-alert")}<span>${esc(shared)}</span></p>` : "";
  list.innerHTML = !shown.length ? `<p class="bd-picker-empty">${esc(L("pickerNone"))}</p>`
    : note + byGroup(legal, row) + (!rest.length ? "" : legal.length
      ? `<div class="bd-picker-group" role="group" aria-label="${head}"><div class="bd-picker-group-title" aria-hidden="true">${head}</div>${rest.map(row).join("")}</div>`
      : rest.map(row).join(""));
  const rows = [...list.querySelectorAll(".bd-picker-row")];
  setActive(rows.find(r => r.dataset.value === ctx.active) ||
            rows.find(r => r.getAttribute("aria-selected") === "true") || rows[0] || null);
}

function setActive(row) {
  dlg.querySelectorAll(".bd-picker-row.is-active").forEach(r => r.classList.remove("is-active"));
  const focusEl = dlg.querySelector(".bd-picker-search") || dlg.querySelector(".bd-picker-list");
  const eff = dlg.querySelector(".bd-picker-effect");
  if (!row) { ctx.active = null; focusEl.removeAttribute("aria-activedescendant"); eff.textContent = ""; return; }
  row.classList.add("is-active");
  ctx.active = row.dataset.value;
  focusEl.setAttribute("aria-activedescendant", row.id);
  const i = ctx.items.find(x => x.value === row.dataset.value);
  eff.textContent = i?.reason || i?.detail || "";
  row.scrollIntoView?.({ block: "nearest" });
}

function onKey(e) {
  if (!ctx) return;
  const rows = [...dlg.querySelectorAll(".bd-picker-row")];
  const i = rows.findIndex(r => r.dataset.value === ctx.active);
  const go = (j) => { e.preventDefault(); setActive(rows[Math.max(0, Math.min(rows.length - 1, j))]); };
  switch (e.key) {
    case "Escape":    if (e.target.matches("input")) { e.preventDefault(); dlg.close(); } break;
    case "ArrowDown": go(i + 1); break;
    case "ArrowUp":   go(i - 1); break;
    case "PageDown":  go(i + 8); break;
    case "PageUp":    go(i - 8); break;
    case "Home":      if (!e.target.matches("input")) go(0); break;
    case "End":       if (!e.target.matches("input")) go(rows.length - 1); break;
    case "Enter":
      if (rows[i] && !e.target.closest("[data-close]")) { e.preventDefault(); pickRow(rows[i]); }
      break;
  }
}

function pickRow(row) {
  if (row.getAttribute("aria-disabled") === "true") { setActive(row); return; }
  const { inst } = ctx;
  const v = row.dataset.value;
  dlg.close();
  choose(inst, v);
  if (inst.select.isConnected) inst.btn?.focus();
}
