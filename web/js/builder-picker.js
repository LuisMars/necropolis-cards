/**
 * Builder: the "+ Add …" picker and the campaign's "remove an item" choice.
 *
 * One shared modal <dialog> (showModal: the browser traps focus, Escape
 * closes it) lists what a model can add to one of its lists: a search field
 * (accent- and case-blind, by name and kind; only when none match, by rules text), filter chips by
 * kind where the list has them, and the rows, grouped as on the cards. Each
 * row shows its cost, a short summary from the card row and, if adding it
 * would break a rule, why (the Builder warns, it never blocks).
 *
 * In a campaign the list opens with "From the stash (free)" before "Buy at
 * the Markets". Adding keeps the dialog open ("Added Blade") so several
 * items go in one go; Done closes it and focus goes back to the button that
 * opened it.
 *
 * This module holds no gathering state. builder-tab.js hands it hooks that
 * read the working copy and make each change through its own `edit()`.
 */

import { icon } from "./lucide.js";
import { state } from "./state.js";
import { escapeHtml, foldText as norm } from "./util.js";
import { pickField } from "./i18n.js";
import { slug, TRAIT_CATEGORIES, WEAPON_CATEGORIES } from "./builder/catalog.js";
import { campaignStarted } from "./builder/rules.js";
import { buyPrice, sellValue } from "./builder/campaign.js";
import { label, itemName, plural } from "./builder/messages.js";
import { togglePin, compareTable } from "./builder/compare.js";
import { splitByRule, effectLine } from "./builder/pick-order.js";

const esc = escapeHtml;
const lang = () => state.lang || "en";
const L = (k) => label(k, lang());
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
const catalog = () => state.catalog;
const improvised = (key) => /improvised-weapon$/.test(key);

/** Category headings, as on the cards. */
const CAT_TITLE = {
  "basic-leader-traits":      ["Basic leader traits", "Rasgos básicos de líder"],
  "covenant-leader-traits":   ["Covenant leader traits", "Rasgos de líder de pacto"],
  "covenant-wretched-traits": ["Covenant traits", "Rasgos de pacto"],
  "wretched-undead-traits":   ["Wretched Undead traits", "Rasgos de No Muertos Miserables"],
  "melee-weapons":            ["Melee", "Cuerpo a cuerpo"],
  "ranged-weapons":           ["Ranged", "A distancia"],
  "thrown-weapons":           ["Thrown", "Arrojadizas"],
  "colossal-weapons":         ["Colossal", "Colosales"],
  "armours":                  ["Armour", "Armaduras"],
  "miscellaneous-equipment":  ["Equipment", "Equipo misceláneo"],
};
const catTitle = (c) => (lang() === "es" ? CAT_TITLE[c]?.[1] : CAT_TITLE[c]?.[0]) || c;
const catRows = (c) => (catalog().bundle.categories[c]?.rows || []).map(r => [`${c}/${slug(r.name)}`, r]);

/** A list's options as groups: [{id, title, rows: [[key, row], …]}]. */
export function addGroups(list, leader) {
  const cats = (cs) => cs.map(c => ({ id: c, title: catTitle(c), rows: catRows(c) }));
  switch (list) {
    case "traits":    return cats(leader ? TRAIT_CATEGORIES : ["covenant-wretched-traits", "wretched-undead-traits"]);
    case "spells": {
      const groups = new Map();
      for (const r of catalog().bundle.categories.spells?.rows || []) {
        const school = pickField(r, "school", lang()) || r.school || "";
        if (!groups.has(school)) groups.set(school, { id: `school-${slug(r.school)}`, title: school, rows: [] });
        groups.get(school).rows.push([`spells/${slug(r.name)}`, r]);
      }
      return [...groups.values()];
    }
    // Thrown weapons are Miscellaneous Equipment (p.41), as import files them.
    case "weapons":   return cats(WEAPON_CATEGORIES.filter(c => c !== "thrown-weapons"));
    case "armour":    return [{ id: "armours", title: null, rows: catRows("armours") }];
    case "equipment": return cats(["miscellaneous-equipment", "thrown-weapons"]);
  }
  return [];
}

/**
 * The facts a player picks by, in parts: `nums` are the number cells
 * ({k, head, label, text}), `line` the joined text, `rules` the rule text.
 */
export function summaryParts(key, r) {
  const f = (k) => { const v = String(pickField(r, k, lang()) ?? "").trim(); return v === "—" || v === "-" ? "" : v; };
  const cat = key.split("/")[0];
  const nums = [];
  const add = (k, head, label, text) => { if (text) nums.push({ k, head, label: L(label), text }); };
  if (cat.endsWith("-weapons") || cat === "throwing-pots") {
    add("hands", "cmpHands", "handsLabel", f("hands") && plural("handsShort", Number(f("hands")), lang()));
    add("attacks", "cmpAttacks", "attacksShort", f("attacks"));
    add("damage", "cmpDamage", "damageShort", f("damage").replace(/\s+/g, ""));
    add("range", "cmpRange", "rangeShort", f("range") && `${f("range")}"`);
    return { nums, rules: f("special"), rulesHead: "cmpSpecial", order: ["attacks", "damage", "range", "hands"] };
  }
  if (cat === "armours") {
    add("armour", "cmpArmour", "armourShort", f("armour"));
    return { nums, rules: f("effect"), rulesHead: "cmpEffect", order: ["armour"] };
  }
  if (cat === "spells") {
    add("ap", "cmpAp", "apShort", f("ap"));
    add("channel", "cmpChannel", "channelShort", f("channel"));
    return { nums, rules: f("effect"), rulesHead: "cmpEffect", order: ["ap", "channel"] };
  }
  return { nums, lead: f("restrictions"), rules: f("effect"), rulesHead: "cmpEffect", order: [] };
}

/** The few facts a player picks by, from the card row: kept to one line. */
export function summary(key, r) {
  const p = summaryParts(key, r);
  if (p.lead !== undefined) return [p.lead, p.rules];
  const byK = new Map(p.nums.map(n => [n.k, n]));
  const bits = p.order.map(k => byK.get(k)).filter(Boolean).map(n =>
    n.k === "hands" ? n.text : `${n.label} ${n.text}`);
  return [bits.join(" · "), p.rules];
}

/* ---- the picker ------------------------------------------------------------ */

let hooks = {};
let dlg = null;           // the <dialog>
let ctx = null;           // { uid, list, fid, chip, query, active, status }
let rows = [];            // what's drawn: [{value, el}]

/**
 * @param {object} h  hooks from builder-tab.js:
 *   working()                → the gathering on screen
 *   reasons(uid, values)     → Map value → why adding it breaks a rule
 *   effects(uid, values)     → Map value → { reason, delta, total } (optional;
 *                              replaces reasons and fills the effect line)
 *   add(uid, value)          → make the change ("list|key" or "stash|i")
 *   remove(uid, list, i, how) → how: "sell" | "stash" | "discard"
 */
export function initPicker(h) {
  hooks = h;
  const host = document.querySelector('section.tab[data-tab="builder"]') || document.body;
  dlg = document.createElement("dialog");
  dlg.className = "bd-picker";
  dlg.setAttribute("aria-labelledby", "bd-picker-title");
  host.append(dlg);
  dlg.addEventListener("close", () => {
    const back = ctx?.fid;
    ctx = null;
    rows = [];
    dlg.innerHTML = "";
    // The opener was probably redrawn: find it again by its field id.
    if (back) document.querySelector(`[data-fid="${CSS.escape(back)}"]`)?.focus();
  });
  dlg.addEventListener("click", onClick);
  dlg.addEventListener("input", (e) => {
    if (!e.target.matches(".bd-picker-search")) return;
    ctx.query = e.target.value;
    ctx.active = null;
    drawList();
  });
  dlg.addEventListener("keydown", onKey);
  // A click on the backdrop (outside the box) closes it, as Escape does.
  dlg.addEventListener("pointerdown", (e) => { if (e.target === dlg) dlg.close(); });
}

const onPhone = () => matchMedia("(pointer: coarse), (max-width: 860px)").matches;

/** Open the picker for one list of one model. `fid`: the opener's data-fid. */
export function openPicker(uid, list, fid) {
  ctx = { uid, list, fid, chip: "", query: "", active: null, status: "", mode: "add", pins: [], view: "list" };
  drawShell();
  dlg.showModal();
  // On a phone the keyboard would cover the list: focus stays on the dialog.
  if (!onPhone()) dlg.querySelector(".bd-picker-search")?.focus();
}

/** After every Builder redraw: the open picker follows the working copy. */
export function refreshPicker() {
  if (!ctx || !dlg.open || ctx.mode === "choice") return;
  const g = hooks.working();
  if (!g || !g.models.some(m => m.uid === ctx.uid)) { dlg.close(); return; }
  if (ctx.mode === "add") drawList();
}

/** Campaign: what to do with an item taken off a model. */
export function openRemove(uid, list, i, fid) {
  ctx = { uid, list, i: Number(i), fid, mode: "remove" };
  const g = hooks.working();
  const m = g.models.find(x => x.uid === uid);
  const key = m[list][ctx.i];
  const who = m.name || itemName(catalog(), m.profile, lang());
  // Anything with a cost sells (the house rule at campaign.js `sellValue`);
  // only an item that sells for nothing can be thrown away from here.
  const sells = sellValue(catalog(), key) > 0;
  dlg.className = "bd-picker bd-picker-small";
  dlg.innerHTML = `
    <div class="bd-picker-box">
      <header class="bd-picker-head">
        <h2 id="bd-picker-title">${esc(fill(L("removeTitle"), { item: itemName(catalog(), key, lang()), model: who }))}</h2>
      </header>
      <p class="bd-picker-note">${esc(L(sells ? "removeHint" : "removeHintFree"))}</p>
      <div class="bd-picker-choices">
        ${sells ? `<button type="button" class="primary" data-pk="rm" data-how="sell">${esc(fill(L("sellFor"), { n: sellValue(catalog(), key) }))}</button>` : ""}
        <button type="button" class="${sells ? "secondary" : "primary"}" data-pk="rm" data-how="stash">${esc(L("keepInStash"))}</button>
        ${sells ? "" : `<button type="button" class="secondary" data-pk="rm" data-how="discard">${esc(L("discard"))}</button>`}
        <button type="button" class="link" data-pk="close">${esc(L("cancel"))}</button>
      </div>
    </div>`;
  dlg.showModal();
  dlg.querySelector('[data-pk="rm"]')?.focus();
}

/**
 * The same small dialog for any other question: a title, a note, the choices
 * ({how, text}; the first is the main one) and Cancel, which does nothing.
 * `onPick(how)` runs after the dialog has closed.
 */
export function openChoice({ title, note, choices, fid, onPick }) {
  ctx = { mode: "choice", fid, onPick };
  dlg.className = "bd-picker bd-picker-small";
  dlg.innerHTML = `
    <div class="bd-picker-box">
      <header class="bd-picker-head"><h2 id="bd-picker-title">${esc(title)}</h2></header>
      <p class="bd-picker-note">${esc(note)}</p>
      <div class="bd-picker-choices">
        ${choices.map((c, n) => `<button type="button" class="${n ? "secondary" : "primary"}" data-pk="choice" data-how="${esc(c.how)}">${esc(c.text)}</button>`).join("")}
        <button type="button" class="link" data-pk="close">${esc(L("cancel"))}</button>
      </div>
    </div>`;
  dlg.showModal();
  dlg.querySelector('[data-pk="choice"]')?.focus();
}

function model() {
  return hooks.working()?.models.find(m => m.uid === ctx.uid) || null;
}
const isLeader = (m) => m.profile.startsWith("leaders/");

function drawShell() {
  const m = model();
  const who = m.name || itemName(catalog(), m.profile, lang());
  const groups = addGroups(ctx.list, isLeader(m));
  const chips = groups.length > 1 ? `
      <div class="bd-picker-chips" role="group" aria-label="${esc(L("filterByKind"))}">
        ${[{ id: "", title: L("allKinds") }, ...groups].map(gr =>
          `<button type="button" class="secondary" data-pk="chip" data-chip="${esc(gr.id)}" aria-pressed="${ctx.chip === gr.id}">${esc(gr.title)}</button>`).join("")}
      </div>` : "";
  dlg.className = "bd-picker";
  dlg.innerHTML = `
    <div class="bd-picker-box">
      <header class="bd-picker-head">
        <h2 id="bd-picker-title"${ctx.mode === "add" && onPhone() ? " tabindex=\"-1\" autofocus" : ""}>${esc(fill(L(`pick_${ctx.list}`), { model: who }))}</h2>
        <button type="button" class="secondary bd-picker-x" data-pk="close" aria-label="${esc(L("close"))}" title="${esc(L("close"))}">${icon("x")}</button>
      </header>
      <div class="bd-picker-searchbox">${icon("search")}<input type="search" class="bd-picker-search" role="combobox" aria-expanded="true" aria-autocomplete="list"
             aria-controls="bd-picker-list" aria-label="${esc(L("pickerSearch"))}" placeholder="${esc(L("pickerSearch"))}"
             autocomplete="off" spellcheck="false"></div>
      ${chips}
      <div class="bd-pk-head" aria-hidden="true" hidden></div>
      <div class="bd-picker-list" id="bd-picker-list" role="listbox" aria-label="${esc(L(ctx.list))}"></div>
      <p class="bd-picker-effect" role="status" aria-live="polite"></p>
      <section class="bd-cmp" hidden aria-labelledby="bd-cmp-title"></section>
      <footer class="bd-picker-foot">
        <p class="bd-picker-status" role="status" aria-live="polite"></p>
        <button type="button" class="secondary bd-cmp-open" data-pk="compare" hidden></button>
        <button type="button" class="primary" data-pk="close">${esc(L("done"))}</button>
      </footer>
    </div>`;
  drawList();
}

function drawList() {
  const g = hooks.working();
  const m = model();
  if (!g || !m) return;
  dropStalePins();
  const groups = addGroups(ctx.list, isLeader(m));
  const groupOf = new Map(groups.flatMap(gr => gr.rows.map(([k]) => [k, gr])));
  const q = norm(ctx.query);
  const inChip = (key) => !ctx.chip || groupOf.get(key)?.id === ctx.chip;
  const byName = (key, r) => norm([pickField(r, "name", lang()), r.name, groupOf.get(key)?.title].join(" ")).includes(q);
  const byRules = (key, r) => norm(summary(key, r).join(" ")).includes(q);
  // Name and kind matches win; only when none match do rules texts count.
  const everyRow = [...groups.flatMap(gr => gr.rows), ...(campaignStarted(g) ? (g.gearStash || []).filter(e => e.list === ctx.list).map(e => [e.key, catalog().row(e.key) || {}]) : [])];
  const nameHits = !!q && everyRow.some(([k, r]) => inChip(k) && byName(k, r));
  const keep = (key, r) => inChip(key) && (!q || (nameHits ? byName(key, r) : byRules(key, r)));
  const campaign = campaignStarted(g);
  // From the stash first (campaign only), then the catalogue.
  const stash = campaign ? (g.gearStash || []).map((e, i) => [e, i])
    .filter(([e]) => e.list === ctx.list && keep(e.key, catalog().row(e.key) || {})) : [];
  const shown = groups.map(gr => ({ ...gr, rows: gr.rows.filter(([k, r]) => keep(k, r)) })).filter(gr => gr.rows.length);
  const values = [...stash.map(([, i]) => `stash|${i}`), ...shown.flatMap(gr => gr.rows.map(([k]) => `${ctx.list}|${k}`))];
  const fx = hooks.effects ? hooks.effects(ctx.uid, values) : new Map();
  ctx.fx = fx;
  const why = hooks.effects
    ? new Map([...fx].filter(([, f]) => f.reason).map(([v, f]) => [v, f.reason]))
    : hooks.reasons(ctx.uid, values);
  // A line every row would repeat (the list is at its limit: "6 spells; it should
  // have 5") is said once above the list; row-specific reasons stay on their rows.
  // When only some rows carry it (a trait list where just the basic traits break
  // the one-trait rule), those rows keep a bare warning mark and the note says why.
  const reasoned = values.filter(v => why.get(v));
  const reasonSet = new Set(reasoned.map(v => why.get(v)));
  const shared = reasoned.length > 1 && reasonSet.size === 1 ? [...reasonSet][0] : "";
  const marked = new Set(shared && reasoned.length < values.length ? reasoned : []);
  if (shared) for (const v of reasoned) why.delete(v);

  // Number columns: those any shown row has, in the cards' order. Several
  // number columns turn the rows into a table on a wide screen (see CSS).
  const allKeys = [...stash.map(([e]) => e.key), ...shown.flatMap(gr => gr.rows.map(([k]) => k))];
  const seen = new Map();
  for (const k of allKeys) { const p = summaryParts(k, catalog().row(k) || {}); for (const nn of p.nums) if (!seen.has(nn.k)) seen.set(nn.k, { k: nn.k, head: nn.head, o: p.order.indexOf(nn.k) }); }
  const cols = [...seen.values()].sort((a, b) => a.o - b.o);
  const headEl = dlg.querySelector(".bd-pk-head");
  const wide = cols.length > 0;
  const rulesHead = cols.some(c => ["attacks", "damage", "range", "hands"].includes(c.k)) ? "cmpSpecial" : "cmpEffect";
  headEl.hidden = !wide;
  headEl.innerHTML = wide ? `<span>${esc(L("name"))}</span>${cols.map(c => `<span class="num">${esc(L(c.head))}</span>`).join("")}<span>${esc(L(rulesHead))}</span><span class="num">${esc(L("cmpCost"))}</span>` : "";
  dlg.querySelector(".bd-picker-list").style.setProperty("--pk-n", cols.length);
  headEl.style.setProperty("--pk-n", cols.length);
  dlg.querySelector(".bd-picker-list").classList.toggle("bd-pk-table", wide);

  let n = 0;
  const row = (value, key, cost) => {
    const r = catalog().row(key) || {};
    const [line, rules] = summary(key, r);
    const parts = summaryParts(key, r);
    const reason = why.get(value);
    const id = `bd-pk-${n++}`;
    const pinned = ctx.pins.includes(value);
    const pin = ctx.list === "traits" ? "" : `<button type="button" class="bd-pk-pin" data-pk="pin" data-value="${esc(value)}" aria-pressed="${pinned}"
          aria-label="${esc(L("pin"))}: ${esc(pickField(r, "name", lang()) || key)}" title="${esc(L("pin"))}">${icon("pin")}</button>`;
    return `<div class="bd-picker-row" role="option" id="${id}" data-pk="add" data-value="${esc(value)}" aria-selected="false"
              ${reason ? `aria-describedby="${id}-why"` : shared && (marked.size === 0 || marked.has(value)) ? 'aria-describedby="bd-pk-limit"' : ""}>
        <span class="bd-pk-name">${esc(pickField(r, "name", lang()) || key)}</span>
        <span class="bd-pk-cost">${esc(cost)}${pin}</span>
        ${cols.length ? `<span class="bd-pk-nums">${cols.map(c => { const n = parts.nums.find(x => x.k === c.k);
          return `<span class="bd-pk-n" data-col="${c.k}">${n ? `<i class="bd-pk-nl">${esc(n.label)}</i> ${esc(n.text)}` : ""}</span>`; }).join("")}</span>
        <span class="bd-pk-sum">${parts.lead ? `<b>${esc(parts.lead)}</b> ` : ""}${esc(rules)}</span>` : line || rules ? `<span class="bd-pk-sum">${line ? `<b>${esc(line)}</b>` : ""}${line && rules ? " " : ""}${esc(rules)}</span>` : ""}
        ${marked.has(value) ? `<span class="bd-pk-mark" aria-hidden="true">${icon("triangle-alert")}</span>` : ""}
        ${reason ? `<span class="bd-pk-why" id="${id}-why" data-reason="${esc(reason)}">${icon("triangle-alert")}<span>${esc(reason)}</span></span>` : ""}
      </div>`;
  };
  // Only gear is bought at the Markets; spells and traits are rewards, so a
  // campaign list of them has no Markets heading and no price.
  const buys = ["weapons", "armour", "equipment"].includes(ctx.list);
  const price = ctx.priceOf = (key) => {
    if (campaign && !buys) return "";
    const n = campaign ? buyPrice(g, catalog(), key) : Number(catalog().row(key)?.obols) || 0;
    return n ? `${n} ${L("obols")}` : L("free");
  };
  const section = (title, body) => `<div class="bd-picker-sec" role="group" aria-label="${esc(title)}">
      <div class="bd-picker-sec-title" aria-hidden="true">${esc(title)}</div>${body}</div>`;
  const groupHtml = (gr) => {
    const body = gr.rows.map(([k]) => row(`${ctx.list}|${k}`, k, price(k))).join("");
    return gr.title ? `<div class="bd-picker-group" role="group" aria-label="${esc(gr.title)}">
        <div class="bd-picker-group-title" aria-hidden="true">${esc(gr.title)}</div>${body}</div>` : body;
  };
  // Rows that break no rule come first, in the cards' order; the rest follow
  // under one heading. With nothing legal to put first there is no split.
  const catValue = ([k]) => `${ctx.list}|${k}`;
  const split = shown.map(gr => splitByRule(gr.rows, catValue, why));
  const breaking = split.flatMap(x => x.breaking);
  const ordered = breaking.length && split.some(x => x.legal.length)
    ? [...shown.map((gr, i) => ({ ...gr, rows: split[i].legal })).filter(gr => gr.rows.length),
       { id: "breaks", title: L("breaksRuleHead"), rows: breaking }]
    : shown;
  let html = ordered.map(groupHtml).join("");
  if (campaign) {
    html = (stash.length ? section(L("fromStash"), stash.map(([e, i]) => row(`stash|${i}`, e.key, L("free"))).join("")) : "") +
      (ordered.length ? (buys ? section(L("buyAtMarkets"), html) : html) : "");
  }
  if (shared) html = `<p class="bd-picker-limit" id="bd-pk-limit" role="status">${icon("triangle-alert")}<span>${esc(shared)}</span></p>` + html;
  const list = dlg.querySelector(".bd-picker-list");
  list.innerHTML = html || `<p class="bd-picker-empty">${esc(L("pickerNone"))}</p>`;
  rows = [...list.querySelectorAll(".bd-picker-row")].map(el => ({ value: el.dataset.value, el }));
  const at = ctx.addedAt ?? -1;
  ctx.addedAt = null;
  setActive(rows.find(r => r.value === ctx.active) || (at >= 0 ? rows[Math.min(at, rows.length - 1)] : null) || rows[0] || null, false);
  dlg.querySelectorAll('[data-pk="chip"]').forEach(b => b.setAttribute("aria-pressed", String(b.dataset.chip === ctx.chip)));
  dlg.querySelector(".bd-picker-status").textContent = ctx.status || "";
  drawCompareButton();
}

/* ---- compare: up to three pinned rows side by side ------------------------- */

/** A pinned stash row names a stash slot; once the stash changes it may not. */
function dropStalePins() {
  const g = hooks.working();
  const n = (g?.gearStash || []).length;
  ctx.pins = ctx.pins.filter(v => !v.startsWith("stash|") || Number(v.slice(6)) < n);
}

function drawCompareButton() {
  const b = dlg.querySelector(".bd-cmp-open");
  if (!b) return;
  b.hidden = ctx.pins.length < 2;
  b.textContent = fill(L("compareBtn"), { n: ctx.pins.length });
}

function pinned(value) {
  const g = hooks.working();
  const key = value.startsWith("stash|") ? g.gearStash?.[Number(value.slice(6))]?.key : value.split("|")[1];
  return key ? { value, key, row: catalog().row(key) || {} } : null;
}

function togglePinned(value) {
  const r = togglePin(ctx.pins, value);
  ctx.pins = r.pins;
  ctx.status = r.full ? L("pinMax") : "";
  dlg.querySelector(".bd-picker-status").textContent = ctx.status;
  drawList();
  dlg.querySelector(`.bd-pk-pin[data-value="${CSS.escape(value)}"]`)?.focus();
}

function showCompare(on) {
  ctx.view = on ? "compare" : "list";
  const box = dlg.querySelector(".bd-picker-box");
  for (const sel of [".bd-picker-searchbox", ".bd-picker-chips", ".bd-pk-head", ".bd-picker-list", ".bd-picker-effect", ".bd-cmp-open"]) {
    const el = box.querySelector(sel);
    if (el) el.hidden = on || (sel === ".bd-cmp-open" && ctx.pins.length < 2);
  }
  box.querySelector(".bd-cmp").hidden = !on;
  if (on) {
    drawCompare();
    box.querySelector("#bd-cmp-title")?.focus();
  } else {
    drawList();
    box.querySelector(".bd-cmp-open:not([hidden])")?.focus() || box.querySelector(".bd-picker-search")?.focus();
  }
}

function drawCompare() {
  const g = hooks.working();
  const entries = ctx.pins.map(pinned).filter(Boolean);
  if (entries.length < 2) return showCompare(false);
  const fx = hooks.effects ? hooks.effects(ctx.uid, entries.map(e => e.value)) : new Map();
  const campaign = campaignStarted(g);
  for (const e of entries) {
    e.fx = fx.get(e.value) || null;
    e.price = e.value.startsWith("stash|") ? L("free") : ctx.priceOf(e.key);
  }
  const t = compareTable(entries, lang());
  const head = t.cols.map(c => `<th scope="col"><span class="bd-cmp-name">${esc(c.name)}</span>
      <button type="button" class="secondary" data-pk="unpin" data-value="${esc(c.value)}" aria-label="${esc(L("unpin"))}: ${esc(c.name)}">${esc(L("unpin"))}</button></th>`).join("");
  const body = t.rows.map(r => `<tr><th scope="row">${esc(r.label)}</th>${r.cells.map((c, i) =>
    `<td${r.breaks?.[i] ? ' class="bd-cmp-breaks"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("");
  const use = t.cols.map(c => `<td><button type="button" class="secondary" data-pk="use" data-value="${esc(c.value)}">${esc(L("compareUse"))}</button></td>`).join("");
  const sec = dlg.querySelector(".bd-cmp");
  sec.innerHTML = `
    <div class="bd-cmp-bar"><button type="button" class="secondary" data-pk="cmpback">${icon("chevron-left")}${esc(L("compareBack"))}</button>
      <h3 id="bd-cmp-title" tabindex="-1">${esc(L("compareTitle"))}</h3></div>
    <p class="bd-cmp-hint" hidden>${icon("chevron-right")}<span>${esc(L("compareScroll"))}</span></p>
    <div class="bd-cmp-scroll" tabindex="0" role="region" aria-labelledby="bd-cmp-title">
      <table class="bd-cmp-table" style="--cols:${t.cols.length}"><thead><tr><td></td>${head}</tr></thead>
        <tbody>${body}<tr class="bd-cmp-use"><td></td>${use}</tr></tbody></table>
    </div>`;
  const sc = sec.querySelector(".bd-cmp-scroll"), hint = sec.querySelector(".bd-cmp-hint");
  // A cue that more columns are off to the side: a line above the table and
  // fading edges, both gone once the table fits or is scrolled to its end.
  const cue = () => {
    const more = sc.scrollWidth - sc.clientWidth - sc.scrollLeft > 2;
    hint.hidden = !(sc.scrollWidth > sc.clientWidth + 2) || !more;
    sc.classList.toggle("more-right", more);
    sc.classList.toggle("more-left", sc.scrollLeft > 2);
  };
  sc.addEventListener("scroll", cue, { passive: true });
  cue();
  requestAnimationFrame(cue);
}

function setActive(r, scroll = true) {
  rows.forEach(x => { x.el.classList.toggle("is-active", x === r); x.el.setAttribute("aria-selected", String(x === r)); });
  ctx.active = r?.value || null;
  const input = dlg.querySelector(".bd-picker-search");
  if (r) input?.setAttribute("aria-activedescendant", r.el.id); else input?.removeAttribute("aria-activedescendant");
  if (r && scroll) r.el.scrollIntoView({ block: "nearest" });
  const eff = dlg.querySelector(".bd-picker-effect");
  if (eff) eff.textContent = r ? effectLine(ctx.fx?.get(r.value), lang()) : "";
}

function add(value) {
  const r = rows.find(x => x.value === value);
  const name = r?.el.querySelector(".bd-pk-name")?.textContent || "";
  // The cursor stays on the row added; a stash row taken is gone (or its
  // value now names the next stash item), so the row now in its place.
  ctx.active = value;
  ctx.addedAt = rows.indexOf(r);
  ctx.status = fill(L("addedItem"), { item: name });
  dlg.querySelector(".bd-picker-status").textContent = ctx.status;
  if (value.startsWith("stash|")) ctx.pins = ctx.pins.filter(v => !v.startsWith("stash|"));   // slots shift
  hooks.add(ctx.uid, value);   // the Builder redraws, then refreshPicker()
}

function onClick(e) {
  const el = e.target.closest("[data-pk]");
  if (!el || !ctx) return;
  switch (el.dataset.pk) {
    case "close": dlg.close(); break;
    case "pin":     togglePinned(el.dataset.value); break;
    case "compare": showCompare(true); break;
    case "cmpback": showCompare(false); break;
    case "unpin":
      ctx.pins = ctx.pins.filter(v => v !== el.dataset.value);
      if (ctx.pins.length < 2) showCompare(false); else { drawCompare(); dlg.querySelector("#bd-cmp-title")?.focus(); }
      break;
    case "use": {
      // The same as tapping the row: the change is made, the list comes back
      // with its "Added …" line.
      const value = el.dataset.value;
      const name = el.closest("table").querySelector(`[data-pk="unpin"][data-value="${CSS.escape(value)}"]`)?.closest("th")?.querySelector(".bd-cmp-name")?.textContent || "";
      ctx.active = value;
      ctx.status = fill(L("addedItem"), { item: name });
      ctx.view = "list";
      if (value.startsWith("stash|")) ctx.pins = ctx.pins.filter(v => !v.startsWith("stash|"));
      showCompare(false);
      hooks.add(ctx.uid, value);
      break;
    }
    case "chip":  ctx.chip = el.dataset.chip; ctx.active = null; drawList(); break;
    case "add":   setActive(rows.find(r => r.el === el), false); add(el.dataset.value); break;
    case "rm": {
      const { uid, list, i } = ctx;
      dlg.close();
      hooks.remove(uid, list, i, el.dataset.how);
      break;
    }
    case "choice": {
      const { onPick } = ctx;
      dlg.close();
      onPick(el.dataset.how);
      break;
    }
  }
}

function onKey(e) {
  if (!ctx || ctx.mode !== "add" || ctx.view === "compare" || !rows.length) return;
  const i = rows.findIndex(r => r.value === ctx.active);
  const go = (j) => { e.preventDefault(); setActive(rows[Math.max(0, Math.min(rows.length - 1, j))]); };
  switch (e.key) {
    case "ArrowDown": go(i + 1); break;
    case "ArrowUp":   go(i - 1); break;
    case "PageDown":  go(i + 8); break;
    case "PageUp":    go(i - 8); break;
    case "Enter":
      if (e.target.matches(".bd-picker-search, .bd-picker-row") && ctx.active) { e.preventDefault(); add(ctx.active); }
      break;
  }
}

/** Is this item one the stash can take? (Not the free Improvised Weapon.) */
export const stashable = (key) => !improvised(key);
