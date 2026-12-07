/** Campaign: the Bazaar (rulebook p.72) and the next scenario (p.65). */
import { pickField } from "../../../web/js/i18n.js";
import { categoryOf } from "../../../web/js/builder/catalog.js";
import { treasureKind, covenantAllows } from "../../../web/js/builder/rules.js";
import {
  buyGear, buyPrice, recruit, recruitPrice, sellGear, sellValue, sellTreasure, sellStashedGear,
  soulBinder, tombRobber, hasAlchemy, buyAlchemy, price, rollScenarioPart, canRerollOmen,
  rollTreasure, treasureTable, weaponLocked, canBuyGear,
} from "../../../web/js/builder/campaign.js";
import { maladiesOf } from "../../../web/js/builder/ledger.js";
import { covenantReason } from "../../../web/js/builder/messages.js";
import { esc, btn, ib, seg, check, note } from "../ui.js";
import { t, lang } from "../words.js";
import { cat, working, render } from "../app.js";
import { openPicker } from "./picker.js";
import {
  iname, rowOf, catRows, fieldOf, rules, plain, obolsText, modelTitle, isSellsword, catTitle, cc, undoToast, CP,
  previewOf, pickRecipient,
} from "./campaign-common.js";

const bz = () => cat().rules.bazaar || {};
const locText = (key) => {
  const loc = (bz().locations || []).find(l => l.key === key);
  return loc ? plain(pickField(loc, "effect", lang()) || "") : "";
};
const GEAR = [["weapons", ["melee-weapons", "ranged-weapons", "colossal-weapons"]], ["armour", ["armours"]], ["equipment", ["miscellaneous-equipment", "thrown-weapons"]]];

/** The model the next purchase is for: the picked one, else the first that can carry gear. */
export function buyer(g) {
  const m = g.models.find(x => x.uid === CP.buyFor && canBuyGear(x)) || g.models.find(x => canBuyGear(x));
  return m || null;
}

/* ---- tabs ------------------------------------------------------------------- */

function buyTab(g) {
  const m = buyer(g);
  if (!m) return `<p class="muted">${esc(t("sellswordFixed"))}</p>`;
  return `<p class="muted">${esc(locText("markets"))}</p>` +
    `<button type="button" class="pickbtn fr" data-act="cp-buy-for" data-fk="cp-buy-for" aria-haspopup="dialog"><small>${esc(t("cpBuyFor"))}</small><b>${esc(modelTitle(m))}</b></button>` +
    `<div class="row">${btn("cp-buy", t("cpBuyBtn"), { kind: "line", ic: "shopping-bag", attrs: 'aria-haspopup="dialog"' })}</div>`;
}

function recruitTab() {
  return `<p class="muted">${esc(locText("markets"))}</p><div class="row">${btn("cp-recruit", t("cpRecruitBtn"), { kind: "line", ic: "user-plus", attrs: 'aria-haspopup="dialog"' })}</div>`;
}

function sellRow(name, who, value, act, args) {
  return `<li><div class="cp-row-main"><b>${esc(name)}</b>${who ? `<span class="muted">${esc(who)}</span>` : ""}</div>` +
    `<div class="cp-row-act">${btn(act, t("cpSellRow", { n: value }), { kind: "line", args, attrs: `aria-label="${esc(`${t("sell")} ${name}${who ? `, ${who}` : ""}: ${t("obolsN", { n: value })}`)}"` })}</div></li>`;
}

function sellTab(g) {
  const items = [];
  for (const m of g.models) for (const lst of ["weapons", "armour", "equipment"]) (m[lst] || []).forEach((k, n) => {
    const v = sellValue(cat(), k);
    if (v > 0 && !weaponLocked(cat(), m, lst, n)) items.push(sellRow(iname(k), modelTitle(m), v, "cp-sell", { uid: m.uid, list: lst, i: n }));
  });
  (g.gearStash || []).forEach((e, n) => { const v = sellValue(cat(), e.key); if (v > 0) items.push(sellRow(iname(e.key), t("cpGearStash"), v, "cp-sell-stash", { i: n })); });
  const tv = (k) => (treasureKind(cat(), k) === "greater" ? bz().sell_greater_treasure ?? 50 : bz().sell_minor_treasure ?? 10);
  const holders = [[null, t("cpStashHolder"), g.stash || []], ...g.models.map(m => [m.uid, modelTitle(m), m.treasures || []])];
  for (const [from, who, list] of holders) list.forEach((k, n) => items.push(sellRow(iname(k), who, tv(k), "cp-sell-t", { from: from || "", i: n })));
  return note(t("cpSellNote"), "info") +
    (items.length ? `<ul class="cp-rows">${items.join("")}</ul>` : `<p class="muted">${esc(t("cpNothingSell"))}</p>`);
}

function servicesTab(g) {
  const c = g.campaign;
  const souls = g.models.flatMap(m => maladiesOf(m, cat().rules).map(mal => {
    const def = (cat().rules.maladies || []).find(x => x.key === mal.key) || {};
    const nm = pickField(def, "name", lang()) || mal.key;
    return `<li><div class="cp-row-main"><b>${esc(nm)}${mal.stat ? ` (${esc(t(mal.stat))})` : ""}</b><span class="muted">${esc(modelTitle(m))}</span></div>` +
      `<div class="cp-row-act">${btn("cp-soul", t("cpSoulRemove", { n: bz().soul_binder ?? 50 }), { kind: "line", args: { uid: m.uid, ref: mal.ref } })}</div></li>`;
  }));
  let tomb;
  if (c.tombRobberUsed) tomb = `<p class="muted">${esc(t("tombUsed"))}</p>`;
  else {
    const row = c.tombRoll ? `<ul class="cp-rows"><li><div class="cp-row-main"><b>${esc(iname(c.tombRoll))}</b><span class="muted">${esc(rules(c.tombRoll))}</span></div>` +
      `<div class="cp-row-act">${btn("cp-tomb-take", t("cpTombPay", { n: bz().tomb_robber ?? 30 }), { kind: "line" })}${btn("cp-tomb-decline", t("decline"), { kind: "quiet" })}</div></li></ul>` : "";
    tomb = `<div class="row">${btn("cp-tomb-roll", t(c.tombRoll ? "cpReroll" : "cpTombRoll"), { kind: "line", ic: "dices" })}${btn("cp-tomb-table", t("cpFromTable"), { kind: "line" })}</div>${row}`;
  }
  let alch = "";
  if (hasAlchemy(g, cat())) {
    alch = `<h3 class="cp-sub">${esc(t("alchemy"))}</h3><p class="muted">${esc(locText("alchemy-workshop") || "")}</p>` +
      (c.alchemyBought ? `<p class="muted">${esc(t("alchemyDone"))}</p>` : `<div class="row">${btn("cp-alch", t("cpAlchBtn"), { kind: "line", ic: "flask-conical", attrs: 'aria-haspopup="dialog"' })}</div>`);
  }
  return `<h3 class="cp-sub">${esc(t("soulBinder"))}</h3><p class="muted">${esc(locText("soul-binder"))}</p>` +
    (souls.length ? `<ul class="cp-rows">${souls.join("")}</ul>` : `<p class="muted">${esc(t("noMaladies"))}</p>`) +
    `<h3 class="cp-sub">${esc(t("tombRobber"))}</h3><p class="muted">${esc(locText("tomb-robber"))}</p>${tomb}${alch}`;
}

export function bazaarBody(g) {
  const tab = CP.tab;
  return seg("cp-tab", [
    { value: "buy", label: t("cpTabBuy") }, { value: "recruit", label: t("cpTabRecruit") },
    { value: "sell", label: t("cpTabSell") }, { value: "services", label: t("cpTabServices") },
  ], tab, { label: t("cpBazaarLabel"), cls: "cp-tabs" }) +
    `<div class="cp-pane" role="group" aria-label="${esc(t(`cpTab${tab[0].toUpperCase()}${tab.slice(1)}`))}">${tab === "buy" ? buyTab(g) : tab === "recruit" ? recruitTab() : tab === "sell" ? sellTab(g) : servicesTab(g)}</div>`;
}

/* ---- the next scenario -------------------------------------------------------- */

const PARTS = [["environments", "environment", "environment"], ["missions", "mission", "mission"], ["dread-omens", "omen", "omen"]];
const setPart = (g, part, v) => { g.campaign.nextScenario = { ...(g.campaign.nextScenario || {}), [PARTS.find(p => p[0] === part)[1]]: v || null }; };

function partRow(g, [cat_, key, lab]) {
  const cur = (g.campaign.nextScenario || {})[key];
  const what = t(lab).toLowerCase();
  const reroll = cat_ === "dread-omens" && cur && canRerollOmen(g) && !g.campaign.omenRerolled
    ? btn("cp-scn-roll", t("rerollOmen"), { kind: "line", ic: "dices", args: { part: cat_, reroll: 1 } }) : "";
  return `<li><div class="cp-row-main"><span class="sc">${esc(t(lab))}</span><b>${esc(cur ? iname(cur) : t("cpNone"))}</b></div>` +
    `<div class="cp-row-act">${btn("cp-scn-roll", t("cpRoll"), { kind: "line", ic: "dices", args: { part: cat_ }, attrs: `aria-label="${esc(t("cpRollFor", { what }))}"` })}` +
    btn("cp-scn-pick", t("cpChoose"), { kind: "line", args: { part: cat_ }, attrs: `aria-haspopup="dialog" aria-label="${esc(t("cpChooseFor", { what }))}"` }) +
    (cur ? ib("cp-scn-clear", "x", t("cpClearFor", { what }), { args: { part: cat_ } }) : "") + reroll + `</div></li>`;
}

export function scenarioBody(g) {
  const c = g.campaign;
  return `<p class="muted">${esc(t("cpScnHint"))}</p><ul class="cp-rows">${partRow(g, PARTS[0])}${partRow(g, PARTS[1])}</ul>` +
    check("cp-omen-agree", t("bothAgree"), !!c.omenAgreed) +
    (c.omenAgreed ? `<ul class="cp-rows">${partRow(g, PARTS[2])}</ul>` : "");
}
export const scenarioCount = (g) => { const n = Object.values(g.campaign.nextScenario || {}).filter(Boolean).length; return n ? `${n} / 3` : ""; };

/** Rows of a scenario table for the picker. */
export function scenarioRows(c_) {
  return catRows(c_).map(([k, r]) => ({
    value: k, name: iname(k), costText: "",
    meta: fieldOf(k, "restrictions"),
    rules: [fieldOf(k, "effect"), fieldOf(k, "objectives"), fieldOf(k, "victory")].filter(Boolean).join(" "),
  }));
}

/* ---- pickers ------------------------------------------------------------------ */

function gearRows(g) {
  const rows = [];
  for (const [lst, cats] of GEAR) for (const c_ of cats) for (const [k] of catRows(c_)) {
    const p = buyPrice(g, cat(), k);
    if (!(p > 0)) continue;
    rows.push({ value: `${lst}|${k}`, name: iname(k), cost: p, costText: obolsText(p), group: catTitle(c_), kind: c_, meta: fieldOf(k, "restrictions"), rules: rules(k) });
  }
  return rows;
}

function pickBuyFor(opener) {
  const g = working();
  openPicker({
    title: t("cpBuyFor"),
    rows: g.models.map(m => ({ value: m.uid, name: modelTitle(m), costText: "", meta: iname(m.profile), blocked: canBuyGear(m) ? "" : t("sellswordFixed"), current: m.uid === buyer(g)?.uid })),
    confirmLabel: (r) => t("confirmUse", { name: r.name }),
    onConfirm: (uid) => { CP.buyFor = uid; render(); },
  }, opener);
}

function pickGear(opener) {
  const g = working();
  const m = buyer(g);
  if (!m) return;
  const rows = gearRows(g);
  const kinds = [...new Map(rows.map(r => [r.kind, { value: r.kind, label: r.group }])).values()];
  openPicker({
    title: t("cpBuyTitle", { name: modelTitle(m) }), rows, kinds,
    preview: (v) => previewOf(working(), m.uid, (copy) => { const [l, k] = v.split("|"); buyGear(copy, cat(), m.uid, l, k); }),
    confirmLabel: (r, fx) => (fx.reason ? t("addAnyway") : t("cpBuyConfirm", { name: r.name })),
    onConfirm: (v) => cc((copy) => { const [l, k] = v.split("|"); buyGear(copy, cat(), m.uid, l, k); return { toast: t("cpBought", { name: iname(k) }), undo: true }; }),
  }, opener);
}

function pickRecruit(opener) {
  const g = working();
  const rows = catRows("minions").map(([k, r]) => {
    const code = covenantAllows(g, k, cat());
    const p = recruitPrice(g, cat(), k);
    return {
      value: k, name: iname(k), cost: p, costText: obolsText(p), group: catTitle("minions"),
      meta: [pickField(r, "keyword", lang()), pickField(r, "base", lang())].filter(Boolean).join(", "),
      rules: plain(String(pickField(r, "special_rules", lang()) || "").trim()),
      blocked: code ? covenantReason(code, cat().covenant(g.covenant), cat(), lang()) : "",
    };
  });
  openPicker({
    title: t("cpRecruitTitle"), rows, kinds: [],
    preview: (v) => previewOf(working(), null, (copy) => { recruit(copy, cat(), v); }),
    confirmLabel: (r, fx) => (fx.reason ? t("addAnyway") : t("cpRecruitConfirm", { name: r.name })),
    onConfirm: (v) => cc((copy) => { recruit(copy, cat(), v); return { toast: t("cpRecruitConfirm", { name: iname(v) }), undo: true }; }),
  }, opener);
}

function tableRows(kind) {
  return treasureTable(cat(), kind).map((k, n) => ({ value: k, name: `${["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][n] || n + 1}. ${iname(k)}`, costText: "", rules: rules(k) }));
}

/* ---- actions ------------------------------------------------------------------ */

export const bazaarActions = {
  "cp-tab": (d) => { CP.tab = d.value; render(); },
  "cp-buy-for": (d, el) => pickBuyFor(el),
  "cp-buy": (d, el) => pickGear(el),
  "cp-recruit": (d, el) => pickRecruit(el),
  "cp-sell": (d) => cc((g) => { const k = g.models.find(m => m.uid === d.uid)[d.list][Number(d.i)]; sellGear(g, cat(), d.uid, d.list, Number(d.i)); return { toast: `${t("sell")} ${iname(k)}`, undo: true }; }),
  "cp-sell-stash": (d) => cc((g) => { const k = g.gearStash[Number(d.i)]?.key; sellStashedGear(g, cat(), Number(d.i)); return { toast: `${t("sell")} ${iname(k)}`, undo: true }; }),
  "cp-sell-t": (d) => cc((g) => { sellTreasure(g, cat(), d.from || null, Number(d.i)); return { toast: t("cpSold"), undo: true }; }),
  "cp-soul": (d) => cc((g) => { soulBinder(g, cat(), d.uid, d.ref); return { toast: t("soulBinder"), undo: true }; }),
  "cp-tomb-roll": () => cc((g) => { g.campaign.tombRoll = rollTreasure(cat(), "minor")[0]; }),
  "cp-tomb-table": (d, el) => openPicker({
    title: t("cpTableTitle", { kind: t("minorT") }), rows: tableRows("minor"), confirmLabel: (r) => t("confirmUse", { name: r.name.replace(/^[IVX]+\. /, "") }),
    onConfirm: (k) => cc((g) => { g.campaign.tombRoll = k; }),
  }, el),
  "cp-tomb-take": (d, el) => {
    const key = working().campaign.tombRoll;
    if (!key) return;
    pickRecipient({
      title: t("cpTombTitle", { name: iname(key) }), key, opener: el,
      apply: (copy, to) => { tombRobber(copy, cat(), key, { pay: true, to }); copy.campaign.tombRoll = null; },
    });
  },
  "cp-tomb-decline": () => cc((g) => { tombRobber(g, cat(), g.campaign.tombRoll, { pay: false }); g.campaign.tombRoll = null; }),
  "cp-alch": (d, el) => {
    const g = working();
    const rows = [...catRows("potions"), ...catRows("throwing-pots")].map(([k, r]) => ({ value: k, name: iname(k), cost: price(r), costText: obolsText(price(r)), rules: rules(k), group: catTitle(k.split("/")[0]) }));
    openPicker({
      title: t("cpAlchTitle"), rows, kinds: [], confirmLabel: (r) => t("cpBuyConfirm", { name: r.name }),
      onConfirm: (key) => pickRecipient({
        title: t("cpGiveTitle", { name: iname(key) }), key, opener: document.querySelector('[data-fk="cp-alch"]'),
        apply: (copy, to) => { buyAlchemy(copy, cat(), key, to); },
      }),
    }, el);
  },
  "cp-scn-roll": (d) => cc((g) => { setPart(g, d.part, rollScenarioPart(cat(), d.part)); if (d.reroll) g.campaign.omenRerolled = true; }),
  "cp-scn-pick": (d, el) => openPicker({
    title: t("cpChooseFor", { what: t(PARTS.find(p => p[0] === d.part)[2]).toLowerCase() }), rows: scenarioRows(d.part), kinds: [],
    confirmLabel: (r) => t("confirmUse", { name: r.name }),
    onConfirm: (k) => cc((g) => { setPart(g, d.part, k); }),
  }, el),
  "cp-scn-clear": (d) => cc((g) => { setPart(g, d.part, null); }),
};
// check() fires `change` with the checked flag: it is an input handler.
export const bazaarInputs = { "cp-omen-agree": (v) => cc((g) => { g.campaign.omenAgreed = !!v; if (!v) setPart(g, "dread-omens", null); }) };
