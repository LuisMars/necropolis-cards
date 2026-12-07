/**
 * The picker: one dialog for every choice (a model type, a weapon, a spell,
 * a trait, gear in the Bazaar…). Full rules and costs on every row; legal
 * rows first, then "Would break a rule" with one reason each (a reason every
 * row shares is said once above the list); choosing a row shows what it
 * would change before anything is kept. It has its own small render loop so
 * typing in the search never rebuilds the page.
 *
 * openPicker(spec):
 *   title       dialog title
 *   rows        [{ value, name, cost (number|null), costText, kind, group, rules, meta, current }]
 *   kinds       optional [{ value, label }] filter
 *   preview(value) → { delta, total, totalWas, reason, fresh[], fixed[], statsNow, statsWas, note } (lazy, cached)
 *   confirmLabel(row, fx) → string
 *   onConfirm(value)
 *   compare     optional (row) → catalogue key for rows that can be pinned (up to 3) and set side by side
 *               (weapons, armour, spells…); the picker then offers Pin and "Compare (n)"
 */
import { foldText } from "../../../web/js/util.js";
import { esc, icon, ib, btn, ctl, seg, openDialog, stats, note, leftHtml, toast } from "../ui.js";
import { t, lang } from "../words.js";
import { togglePin, compareTable } from "../../../web/js/builder/compare.js";
import { pickField } from "../../../web/js/i18n.js";
import { state } from "../../../web/js/state.js";

let P = null;   // the open picker: { spec, q, kind, sel, fx: Map, pins: [], view: "list" | "compare" }

const colls = {};
const coll = () => colls[lang()] ||= new Intl.Collator(lang(), { sensitivity: "base" });
setTimeout(coll, 300);   // loading the collation data takes a while; do it before the first picker opens
const signed = (d) => d > 0 ? t("plusObols", { n: d }) : d < 0 ? t("minusObols", { n: -d }) : t("noCost");

function fxOf(value) {
  if (!P.fx.has(value)) P.fx.set(value, P.spec.preview ? P.spec.preview(value) : null);
  return P.fx.get(value);
}

/** Try every row's change a few at a time after the first paint, then redraw if any row would break. */
function warm(d) {
  const todo = P.spec.rows.filter(r => !r.blocked && !P.fx.has(r.value));
  const step = () => {
    if (!P || !d.isConnected) return;
    for (const r of todo.splice(0, 6)) fxOf(r.value);
    if (todo.length) { setTimeout(step); return; }
    P.warm = true;
    if (P.spec.preview) {   // every row can now say what it changes
      const had = d.querySelector(".opt:focus")?.dataset.pk;
      const list = d.querySelector(".pk-list"), top = list.scrollTop;
      drawList(d);
      list.scrollTop = top;
      if (had) [...d.querySelectorAll(".opt")].find(o => o.dataset.pk === had)?.focus();
    }
  };
  if (P.spec.preview) setTimeout(step, 120); else P.warm = true;
}

function visibleRows() {
  const q = foldText(P.q || "");
  const rows = P.spec.rows.filter(r => !P.kind || r.kind === P.kind);
  if (!q) return rows;
  const by = (r, s) => foldText(s || "").includes(q);
  const names = rows.filter(r => by(r, `${r.name} ${r.group || ""}`));
  return names.length ? names : rows.filter(r => by(r, `${r.rules} ${r.meta || ""}`));
}

/** Under the price: what choosing this row changes in the total, and when it goes over the limit. */
function rowFx(r) {
  const fx = !r.blocked && P.fx.get(r.value);
  if (!fx || fx.total == null || fx.error) return "";
  // One cost per row: the price is the cost; the signed change is shown only when it differs (a swap or a replaced item).
  const same = r.cost != null && (fx.delta || 0) === r.cost;
  return (same ? "" : `<small class="od${fx.over ? " bad" : ""}">${esc(signed(fx.delta || 0))}</small>`) +
    (fx.over && !fx.reason ? `<small class="od bad">${esc(t("overBy", { n: fx.over }))}</small>` : "");
}

function rowHtml(r, why, brk = !!why) {
  const id = `pk-${btoa(unescape(encodeURIComponent(r.value))).replace(/[^\w]/g, "")}`;
  return ctl("", `<span class="on">${esc(r.name)}${P.pins.includes(r.value) ? `<span class="cur pinned">${icon("pin")}${esc(t("pinned"))}</span>` : ""}${r.current ? `<span class="cur">${esc(t("current"))}</span>` : ""}</span>` +
    `<span class="oc num">${esc(r.costText ?? "")}${rowFx(r)}</span>` +
    (r.meta ? `<span class="om">${esc(r.meta)}</span>` : "") +
    (r.rules ? `<span class="or">${esc(r.rules)}</span>` : "") +
    (why ? `<span class="ow" id="${id}-w">${icon("triangle-alert")}<span>${esc(why)}</span></span>` : ""),
    { role: "option", cls: "opt" + (brk ? " brk" : ""), attrs: `id="${id}" data-pk="${esc(r.value)}" aria-selected="${P.sel === r.value}"${why ? ` aria-describedby="${id}-w"` : ""}` });
}

function drawList(d) {
  const rows = visibleRows();
  // Until warm() has tried every row, only rows already tried can be marked as breaking.
  const why = new Map(rows.map(r => [r.value, r.blocked || (P.warm || P.fx.has(r.value) ? fxOf(r.value)?.reason : "") || ""]));
  const breaking = rows.filter(r => why.get(r.value));
  const reasons = new Set(breaking.map(r => why.get(r.value)));
  const shared = breaking.length > 1 && reasons.size === 1 && breaking.length === rows.length ? [...reasons][0] : "";
  const legal = rows.filter(r => !why.get(r.value));
  const sort = (a, b) => (b.current ? 1 : 0) - (a.current ? 1 : 0) || coll().compare(a.name, b.name);
  // Legal rows keep their groups (the cards' order of kinds), A to Z inside each.
  const groups = [];
  for (const r of legal) { let gr = groups.find(x => x.title === (r.group || "")); if (!gr) groups.push(gr = { title: r.group || "", rows: [] }); gr.rows.push(r); }
  let html = shared ? note(shared, "prob", { id: "pk-shared" }).replace('class="note', 'class="pk-shared note') : "";
  for (const gr of groups) {
    if (gr.title && groups.length > 1) html += `<p class="pk-grp" aria-hidden="true">${esc(gr.title)}</p>`;
    html += gr.rows.sort(sort).map(r => rowHtml(r, "")).join("");
  }
  if (breaking.length && !shared) {
    // Rows that share one reason are listed under it, said once.
    html += `<p class="pk-grp bad">${esc(t("wouldBreak"))}</p>`;
    const by = new Map();
    for (const r of breaking.sort(sort)) { const w = why.get(r.value); if (!by.has(w)) by.set(w, []); by.get(w).push(r); }
    for (const [w, rs] of by) html += rs.length > 1
      ? note(w, "prob").replace('class="note', 'class="pk-shared note') + rs.map(r => rowHtml(r, "", true)).join("")
      : rs.map(r => rowHtml(r, w)).join("");
  } else if (shared) html += breaking.sort(sort).map(r => rowHtml(r, "", true)).join("");
  const list = d.querySelector(".pk-list");
  list.innerHTML = html || `<p class="muted">${esc(t("pickerNone"))}</p>`;
  d.querySelector(".pk-count").textContent = t("countOf", { n: rows.length, total: P.spec.rows.length });
  if (!rows.some(r => r.value === P.sel)) P.sel = matchMedia("(min-width: 861px)").matches ? list.querySelector(".opt")?.dataset.pk ?? null : null;
  list.querySelectorAll(".opt").forEach(o => o.setAttribute("aria-selected", String(o.dataset.pk === P.sel)));
  drawPreview(d);
}

function drawPreview(d) {
  const box = d.querySelector(".pk-prev");
  const r = P.spec.rows.find(x => x.value === P.sel);
  const now = P.spec.context?.();
  const nowHtml = now?.stats ? `<div class="pk-now"><span class="sc">${esc(t("nowLabel", { name: now.name }))}</span>${stats(now.stats)}</div>` : "";
  if (!r) { box.innerHTML = `<div class="pk-prev-in">${nowHtml}<p class="muted">${esc(t("pickRow"))}</p></div><div class="pk-bar">${btn("pk-ok", t("pickRowShort"), { kind: "line", disabled: true })}</div>`; return; }
  const fx = fxOf(r.value) || {};
  const why = r.blocked || fx.reason;
  let body = (fx.statsNow ? "" : nowHtml) + `<h3>${esc(r.name)}</h3>`;
  if (fx.total != null) body += `<p class="pk-tot"><span class="sc">${esc(t("totalNow"))}</span> ${fx.delta ? `<s class="num">${fx.totalWas}</s> ` : ""}<b class="num">${fx.total}</b> <span>${esc(t("obols"))}</span> <span class="muted">(${esc(signed(fx.delta || 0))})</span></p>`;
  if (fx.left != null) body += `<p>${leftHtml(fx.left, "pk-left")}</p>`;
  if (fx.statsNow) body += stats(fx.statsNow, { old: fx.statsWas });
  if (fx.note) body += note(fx.note, "info");
  for (const w of fx.fresh || []) body += note(`${t("newProblems")}: ${w}`, "prob");
  for (const w of fx.fixed || []) body += note(`${t("fixes")}: ${w}`, "info");
  if (r.rules && matchMedia("(min-width: 861px)").matches) body += `<p>${esc(r.rules)}</p>`;
  const label = P.spec.confirmLabel ? P.spec.confirmLabel(r, fx) : (why ? t("addAnyway") : t("confirmAdd", { name: r.name }));
  const pinnable = P.spec.compare && P.spec.compare(r);
  const on = P.pins.includes(r.value);
  box.innerHTML = `<div class="pk-prev-in" aria-live="polite">${body}</div>` +
    `<div class="pk-bar">${btn("pk-ok", label, { kind: (r.blocked || r.current) ? "line" : "primary", disabled: !!r.blocked || r.current })}` +
    (pinnable ? ctl("", `${icon("pin")}<span>${esc(on ? t("unpin") : t("pinHere"))}</span>`, { cls: "btn line fr", attrs: `data-pk-pin="${esc(r.value)}" aria-pressed="${on}"` }) : "") + `</div>`;
}

/** The "Compare (n)" button in the tools row: only with two or more pinned. */
function drawCmpButton(d) {
  const b = d.querySelector("[data-pk-compare]");
  b.hidden = P.pins.length < 2;
  b.querySelector("span").textContent = t("compareBtn", { n: P.pins.length });
}

function drawCompare(d) {
  const entries = P.pins.map(v => {
    const r = P.spec.rows.find(x => x.value === v);
    const key = P.spec.compare(r);
    return { value: v, key, row: state.catalog.row(key), price: r.costText || t("free"), fx: fxOf(v) };
  });
  const tb = compareTable(entries, lang());
  const head = tb.cols.map(c => `<th scope="col"><span class="cmp-name">${esc(c.name)}</span>` +
    btn("pk-use", t("compareUse"), { kind: "line", args: { v: c.value } }) +
    btn("pk-unpin", t("unpin"), { kind: "quiet", args: { v: c.value } }) + `</th>`).join("");
  const body = tb.rows.map(r => `<tr><th scope="row">${esc(r.label)}</th>${r.cells.map((c, i) => `<td${r.breaks?.[i] ? ' class="brk"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("");
  d.querySelector(".pk-cmp").innerHTML = `<div class="cmp-bar">${btn("pk-back", t("compareBack"), { kind: "line", ic: "chevron-left" })}<h3 id="cmp-t" tabindex="-1">${esc(t("compareTitle"))}</h3></div>` +
    `<div class="cmp-scroll" tabindex="0" role="region" aria-labelledby="cmp-t"><table class="cmp-table" style="--cols:${tb.cols.length}"><thead><tr><td></td>${head}</tr></thead>` +
    `<tbody>${body}</tbody></table></div>`;
}

function showCompare(d, on) {
  P.view = on ? "compare" : "list";
  d.classList.toggle("comparing", on);
  d.querySelector(".pk-cmp").hidden = !on;
  d.querySelector(".pk-tools").hidden = on;
  d.querySelector(".pk-main").hidden = on;
  if (on) { drawCompare(d); d.querySelector("#cmp-t")?.focus(); }
  else (d.querySelector("[data-pk-compare]:not([hidden])") || d.querySelector("#pk-q"))?.focus();
}

function confirmValue(d, v) {
  const fn = P.spec.onConfirm;
  // After the dialog has handed focus back, so the change can move focus on.
  d.addEventListener("close", () => setTimeout(() => fn(v)), { once: true });
  d.close("ok");
}

export function openPicker(spec, opener) {
  P = { spec, q: "", kind: null, sel: spec.rows.find(r => r.current)?.value ?? null, fx: new Map(), pins: [], view: "list" };
  const kinds = spec.kinds?.length > 1 ? seg("pk-kind", [{ value: "", label: t("all") }, ...spec.kinds], "", { label: t("kind"), cls: "auto" }) : "";
  // Built before the dialog is shown, so the page lays out once.
  const build = (d) => {
  // The picker lays out its own body: tools, list and preview side by side.
  d.querySelector(".dlg-body").outerHTML = `<div class="pk-tools">
      <div class="fld search"><label class="vh" for="pk-q">${esc(t("searchPh"))}</label><span class="box fr">${icon("search")}<input id="pk-q" type="search" placeholder="${esc(t("searchPh"))}" autocomplete="off"></span></div>
      ${kinds}<p class="pk-count" aria-live="polite"></p>${spec.compare ? btn("pk-compare", "", { kind: "line", attrs: "data-pk-compare hidden" }).replace('data-act="pk-compare"', "data-pk-compare") : ""}</div>
    <div class="pk-main"><div class="pk-list" role="listbox" aria-label="${esc(spec.title)}"></div><aside class="pk-prev"></aside></div>
    <section class="pk-cmp" hidden aria-label="${esc(t("compareTitle"))}"></section>`;
  d.querySelector("#pk-q").addEventListener("input", (e) => { P.q = e.target.value; drawList(d); });
  d.addEventListener("click", (e) => {
    const pin = e.target.closest("[data-pk-pin]");
    if (pin) {
      const r = togglePin(P.pins, pin.dataset.pkPin);
      P.pins = r.pins;
      if (r.full) toast(t("pinMax"));
      drawList(d); drawCmpButton(d);
      d.querySelector("[data-pk-pin]")?.focus();
      return;
    }
    if (e.target.closest("[data-pk-compare]")) { showCompare(d, true); return; }
    const act = e.target.closest("[data-act]")?.dataset;
    if (act?.act === "pk-back") { showCompare(d, false); return; }
    if (act?.act === "pk-unpin") {
      P.pins = P.pins.filter(v => v !== act.v);
      if (P.pins.length < 2) { drawList(d); drawCmpButton(d); showCompare(d, false); } else { drawList(d); drawCmpButton(d); drawCompare(d); d.querySelector(".cmp-table .btn")?.focus(); }
      return;
    }
    if (act?.act === "pk-use") { confirmValue(d, act.v); return; }
    const o = e.target.closest(".opt");
    if (o) { P.sel = o.dataset.pk; d.querySelectorAll(".opt").forEach(x => x.setAttribute("aria-selected", String(x === o))); drawPreview(d); return; }
    const k = e.target.closest('[data-act="pk-kind"]');
    if (k) { P.kind = k.dataset.value || null; d.querySelectorAll('[data-act="pk-kind"]').forEach(x => x.setAttribute("aria-checked", String(x === k))); drawList(d); return; }
    if (e.target.closest('[data-act="pk-ok"]')) {
      confirmValue(d, P.sel);
    }
  });
  d.addEventListener("dblclick", (e) => { const o = e.target.closest(".opt:not(.brk)"); if (o) d.querySelector('[data-act="pk-ok"]:not([disabled])')?.click(); });
  d.addEventListener("keydown", (e) => {
    if (!["ArrowDown", "ArrowUp"].includes(e.key) || !e.target.closest(".opt")) return;
    e.preventDefault();
    const os = [...d.querySelectorAll(".opt")];
    const i = os.indexOf(e.target.closest(".opt"));
    const n = os[e.key === "ArrowDown" ? Math.min(i + 1, os.length - 1) : Math.max(i - 1, 0)];
    n.focus(); n.click();
  });
  drawList(d);
  if (spec.compare) drawCmpButton(d);
  };
  const d = openDialog({ id: "picker", title: spec.title, cls: "wide picker", opener, body: "", setup: build, onClose: () => { P = null; } });
  warm(d);
  return d;
}
