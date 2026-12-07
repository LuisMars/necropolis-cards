/**
 * Builder: the first-visit form, the gathering head and view tabs, the
 * folded model list, the open model card, the stash, the Edit gathering and
 * Gatherings dialogs, and the phone menu.
 */
import { state } from "../../../web/js/state.js";
import { pickField } from "../../../web/js/i18n.js";
import { slug, categoryOf } from "../../../web/js/builder/catalog.js";
import { newGathering, copyGathering, nextUid } from "../../../web/js/builder/gathering.js";
import { evaluate, covenantAllows, allowedAffinities, forcedAffinity, campaignStarted, AFFINITIES } from "../../../web/js/builder/rules.js";
import { recruitPrice, recruit, buyPrice, weaponLocked, dismissModel, carriedBy, takeGear } from "../../../web/js/builder/campaign.js";
import { describe, itemName, covenantReason, label, plural, fill } from "../../../web/js/builder/messages.js";
import { ruleLines } from "../../../web/js/builder/rulehelp.js";
import { TRAIT_CATEGORIES, WEAPON_CATEGORIES } from "../../../web/js/builder/catalog.js";
import { store } from "../../../web/js/gatherings.js";
import { clearUndo } from "../../../web/js/builder/undo.js";
import { SAMPLE_JSON } from "../../../web/js/sample.js";
import { fromAppJson } from "../../../web/js/builder/appjson.js";
import { esc, icon, btn, ib, tabs, seg, ctl, pickBtn, stepper, field, note, leftHtml, stats, statLabel, statValue, openDialog, confirmBox, toast, openMenu } from "../ui.js";
import { t, tn, lang } from "../words.js";
import { S, cat, commit, render as rerender, go, working, undo, failText } from "../app.js";
import { addModel, setCovenant, changeProfile, removeItem, pickerAdd, findModel, isLeaderKey, trial, baseline, GEAR, improvised } from "../edits.js";
import { openPicker } from "./picker.js";

const L = (k) => label(k, lang());
const iname = (k) => itemName(cat(), k, lang());
const modelName = (m) => m.name || iname(m.profile);
const rowOf = (k) => cat().row(k) || {};
/** A row's rule lines, with the unit on ranges ("Range 6″"). */
export function lines(k) {
  // Rule text from the cards: no em dashes on screen (": " reads the same).
  const out = ruleLines(rowOf(k), lang(), L).map(x => x.replace(/\s*—\s*/g, ": "));
  if (out.length) out[0] = out[0].replace(new RegExp(`(${L("range")}) (\\d+)(?!″)`), "$1 $2″");
  return out;
}

/* ---- which list a problem belongs to ------------------------------------- */
const WARN_FIELD = {
  "affinity-missing": "affinity", "affinity-not-allowed": "affinity", "covenant-keyword": "affinity",
  "duplicate-trait": "traits", "trait-requirement": "traits", "too-many-traits": "traits", "basic-trait-count": "traits",
  "covenant-leader-trait-missing": "traits", "foreign-covenant-trait": "traits", "unique-trait": "traits", "covenant-traits": "traits",
  "spell-count": "spells", "summon-missing": "spells", "spells-on-minion": "spells", "apprentice-spell": "spells", "covenant-spell-school": "spells",
  "mana-split": "mana",
  "weapon-not-allowed": "weapons", "too-many-hands": "weapons", "too-many-weapons": "weapons",
  "multiple-armour": "armour", "multiple-shields": "armour", "too-much-equipment": "equipment",
};
const LISTS = ["traits", "spells", "weapons", "armour", "equipment"];
const warnField = (m, w) => WARN_FIELD[w.code] || (w.item && LISTS.find(l => (m[l] || []).includes(w.item))) || null;
const warnsAt = (m, e, f) => e.warnings.filter(w => warnField(m, w) === f);
const probs = (ws) => ws.map(w => note(describe(w, cat(), lang()), "prob")).join("");

/* ---- the new gathering form (first visit too) ---------------------------- */

const covenants = () => cat().rules.covenants || [];
const covNote = (c) => String(pickField(rowOf(c.key), "restrictions", lang()) || "").split(" · ").pop() || t("anyKeyword");

function newForm() {
  const nf = S.nf ||= { name: "", cov: null };
  return `<section class="first">
    <img class="art" src="art/horde.webp" alt="" width="640" height="299"><img class="art bone" src="art/horde-dark.webp" alt="" width="640" height="299" loading="lazy">
    <h1>${esc(t("newTitle"))}</h1>
    <p class="lead">${esc(t("firstLine"))}</p>
    ${field("nf-name", t("nameLabel"), nf.name, { ph: t("namePh"), cls: "big" })}
    <div class="fld"><span class="lbl">${esc(t("chooseCovenant"))} <i>(${esc(t("optional"))})</i></span>
    ${seg("nf-cov", covenants().map(c => ({ value: c.key, label: iname(c.key), note: covNote(c) })), nf.cov, { label: t("chooseCovenant"), cls: "left cov", cols: 2 })}</div>
    <div>${btn("nf-start", t("addLeaderBtn"), { kind: "primary", cls: "wide", ic: "plus" })}</div>
    <div class="links">${btn("sample", t("orSample"), { kind: "quiet" })}${btn("import", t("importLink"), { kind: "quiet", ic: "upload" })}
    ${store.list().length && store.current() ? btn("nf-cancel", t("keepOpen"), { kind: "quiet" }) : ""}</div>
  </section>`;
}

/* ---- the gathering head + view tabs -------------------------------------- */

export function viewTabs(c) {
  const v = c.route.view;
  return tabs([
    { href: "#gatherings", label: t("build"), current: v === "build" },
    { href: "#gatherings/campaign", label: t("campaign"), current: v === "campaign" },
    { href: "#gatherings/play", label: t("play"), current: v === "play" },
    { href: "#gatherings/roster", label: t("roster"), current: v === "roster" },
  ], { label: t("viewsLabel"), cls: "l3 measure" });
}

export function gatheringHead(c) {
  const { g, ev } = c;
  const bits = [g.covenant ? iname(g.covenant) : t("noCovenant")];
  if (g.lair?.name) bits.push(g.lair.name);
  if (!campaignStarted(g)) bits.push(t("budgetN", { n: ev.budget ?? ev.deploymentLimit }));
  return `<header class="ghead measure">
    <h1 class="gname">${esc(g.name || t("unnamed"))}</h1>
    <p class="gsum">${bits.map(esc).join(" · ")}</p>
    <div class="gtools">${ib("edit-g", "pencil", t("editGathering"), { show: true, cls: "lbl-wide", attrs: 'aria-haspopup="dialog"' })}${ib("gatherings", "chevrons-up-down", t("openGatherings"), { show: true, cls: "lbl-wide", attrs: 'aria-haspopup="dialog"' })}</div>
  </header>` + viewTabs(c);
}

/* ---- folded rows ---------------------------------------------------------- */

function sub(m, e) {
  const bits = [];
  if (m.name && m.name.trim().toLowerCase() !== iname(m.profile).toLowerCase()) bits.push(iname(m.profile));
  if (e.affinity) bits.push(L(e.affinity));
  if (m.status === "reserve") bits.push(L("reserve"));
  return bits.join(" · ");
}

function foldRow(m, e, over = false) {
  const n = e.warnings.length;
  return ctl("fold", `<span class="nm"><b>${esc(modelName(m))}</b>${sub(m, e) ? `<i>${esc(sub(m, e))}</i>` : ""}${n ? `<span class="bad">${icon("triangle-alert")}${n}</span><span class="vh">${esc(tn("problemsN", n))}</span>` : ""}</span>
    ${stats(e.stats)}
    <span class="cost${over ? " over" : ""}"><b class="num">${e.cost}</b><small>${esc(t("obols"))}</small>${over ? `<span class="ov">${icon("triangle-alert")}<span class="vh">${esc(t("rowOver"))}</span></span>` : ""}</span><span class="chev" aria-hidden="true">${icon("chevron-down")}</span>`, { cls: "fold", args: { uid: m.uid }, attrs: `aria-expanded="false" aria-label="${esc(t("expand", { model: modelName(m) }))}"` });
}

/* ---- the open card -------------------------------------------------------- */

function chips(g, m, list) {
  const items = m[list] || [];
  if (!items.length) return "";
  const camp = campaignStarted(g);
  return `<ul class="chips">` + items.map((k, i) => {
    const r = rowOf(k);
    const n = Number(r.obols) || 0;
    const locked = list === "weapons" && weaponLocked(cat(), m, list, i);
    const leaderTrait = list === "traits" && cat().covenant(g.covenant)?.leader_trait === k && isLeaderKey(m.profile);
    const cost = ["weapons", "armour", "equipment"].includes(list) ? (n ? t("obolsN", { n }) : L("free")) : "";
    const lns = lines(k);
    const lone = list === "weapons" && improvised(k) && items.length === 1;
    const lockWhy = locked || lone ? t("lockedWeapon") : leaderTrait ? t("lockedLeaderTrait") : "";
    return `<li><span class="chip-h"><b>${esc(iname(k))}</b>${cost ? `<span class="cost">${esc(cost)}</span>` : ""}</span>` +
      (lns.length ? `<span class="chip-r">${lns.map(esc).join(" · ")}</span>` : "") +
      (lockWhy ? `<span class="chip-lock">${icon("lock")}<span>${esc(lockWhy)}</span></span>` :
        ib("m-del", "x", t("removeItem", { item: iname(k) }), { args: { uid: m.uid, list, i } })) + `</li>`;
  }).join("") + `</ul>`;
}

const ADD = { traits: ["addTraitBtn", "wTrait"], spells: ["addSpellBtn", "wSpell"], weapons: ["addWeaponBtn", "wWeapon"], armour: ["addArmourBtn", "wArmour"], equipment: ["addEquipBtn", "wEquipment"] };

/** Lists start folded in the open card (Weapons and Armour start open); a list with a problem starts open. */
const LIST_OPEN = { weapons: true, armour: true };
function listOpen(m, list, nprob) {
  const key = `${m.uid}:${list}`;
  const f = (S.lf ||= new Map());
  return f.has(key) ? f.get(key) : (LIST_OPEN[list] || nprob > 0);
}
/** The list heading is the fold button: name, count, problems, chevron. */
function lstHead(m, list, title, count, nprob, open) {
  return `<h3>${ctl("lfold", `<span class="lt">${esc(title)}</span><span class="cnt">${esc(count)}</span>` +
    (nprob ? `<span class="bad">${icon("triangle-alert")}${nprob}<span class="vh"> ${esc(tn("problemsN", nprob).replace(/^\d+\s*/, ""))}</span></span>` : "") +
    icon(open ? "chevron-up" : "chevron-down"), { cls: "lfold", args: { uid: m.uid, list }, attrs: `aria-expanded="${open}" aria-controls="lb-${esc(m.uid)}-${list}"` })}</h3>`;
}

function listBlock(g, m, e, list) {
  const n = (m[list] || []).length;
  const ws = warnsAt(m, e, list);
  const open = listOpen(m, list, ws.length);
  return `<section class="lst" id="l-${esc(m.uid)}-${list}">${lstHead(m, list, L(list), String(n), ws.length, open)}` +
    (open ? `<div id="lb-${esc(m.uid)}-${list}">${chips(g, m, list)}${probs(ws)}` +
    `<div class="add">${btn("m-pick", t(ADD[list][0]), { kind: "line", ic: "plus", args: { uid: m.uid, list }, attrs: 'aria-haspopup="dialog"' })}</div></div>` : "") + `</section>`;
}

function manaBlock(m, e) {
  const used = AFFINITIES.reduce((n, a) => n + (Number(m.mana?.[a]) || 0), 0);
  const left = e.mana - used;
  const ws = warnsAt(m, e, "mana");
  const open = listOpen(m, "mana", ws.length);
  return `<section class="lst" id="l-${esc(m.uid)}-mana">${lstHead(m, "mana", L("mana"), `${used} / ${e.mana}`, ws.length, open)}` +
    (open ? `<div id="lb-${esc(m.uid)}-mana"><div class="mana">` +
    AFFINITIES.map(a => `<div><span>${esc(L(a))}</span>${stepper("m-mana", Number(m.mana?.[a]) || 0, { label: L(a), max: 9, args: { uid: m.uid, aff: a } })}</div>`).join("") +
    `</div><p class="mana-left">${esc(fill(L(left >= 0 ? "manaLeft" : "manaOver"), { n: Math.abs(left), total: e.mana }))}</p>${probs(ws)}</div>` : "") + `</section>`;
}

function costLine(m, e) {
  const price = (k) => Number(rowOf(k).obols) || 0;
  const parts = [[iname(m.profile), price(m.profile)]];
  for (const [list, lab] of [["weapons", "costWeapons"], ["armour", "costArmour"], ["equipment", "costEquipment"]])
    parts.push([L(lab), (m[list] || []).reduce((n, k) => n + price(k), 0)]);
  const used = parts.filter(([, n], i) => i === 0 || n);
  return `${esc(used.map(([a, n]) => `${a}\u00a0${n || L("free")}`).join(" + "))} = <b class="num">${e.cost}</b>&nbsp;${esc(t("obols"))}`;
}

function keywordControl(g, m, e) {
  const force = forcedAffinity(g, m.profile, cat());
  const allowed = allowedAffinities(cat(), m.profile);
  if (force || !allowed.length) return `<div class="pickbtn static"><small>${esc(t("keywordLabel"))}</small><b>${esc(e.affinity ? L(e.affinity) : t("noKeyword"))}</b></div>`;
  return `<div class="fld"><span class="lbl">${esc(t("keywordLabel"))}</span>` +
    seg("m-aff", [{ value: "", label: t("noKeyword") }, ...allowed.map(a => ({ value: a, label: L(a) }))], m.affinity || "", { label: t("chooseKeyword", { model: modelName(m) }), args: { uid: m.uid } }) + `</div>`;
}

/** Obols left of the build budget (or the deployment limit once a campaign runs); negative when over. */
const leftOf = (g, ev) => { const lim = campaignStarted(g) ? ev.deploymentLimit : ev.budget; return lim == null ? null : lim - ev.total; };

function card(g, m, e, ev) {
  const uid = m.uid;
  const swRow = e.isSellsword ? rowOf(m.profile) : null;
  const lists = e.isSellsword
    ? `<section class="lst"><h3>${esc(L("armaments"))}</h3><p>${esc(String(pickField(swRow, "armaments", lang()) || ""))}</p></section>`
    : "";
  const block = (l) => listBlock(g, m, e, l) + (l === "spells" && e.isLeader ? manaBlock(m, e) : "");
  const leftCol = e.isSellsword ? lists : ["traits", ...(e.isLeader ? ["spells"] : [])].map(block).join("");
  const rightCol = e.isSellsword ? "" : ["weapons", "armour", "equipment"].map(block).join("");
  const treasures = (m.treasures || []).length
    ? `<section class="lst"><h3>${esc(L("treasures"))}<span class="cnt">${m.treasures.length}</span></h3><ul class="chips">${m.treasures.map(k =>
        `<li><span class="chip-h"><b>${esc(iname(k))}</b></span><span class="chip-r">${lines(k).map(esc).join(" ")}</span></li>`).join("")}</ul></section>` : "";
  const loose = e.warnings.filter(w => !warnField(m, w) || warnField(m, w) === "affinity");
  return `<article class="mcard fr l" id="m-${esc(uid)}" aria-label="${esc(modelName(m))}">
    <div class="mcard-h">
      ${field("m-name", t("nameLabel"), m.name || "", { args: { uid }, ph: iname(m.profile), cls: "big", hideLabel: true })}
      ${ib("m-menu", "ellipsis", t("modelMenu", { model: modelName(m) }), { args: { uid }, attrs: 'aria-haspopup="menu" aria-expanded="false"' })}
      ${ib("fold", "chevron-up", t("collapse", { model: modelName(m) }), { args: { uid }, attrs: 'aria-expanded="true"' })}
    </div>
    <div class="mcard-body">
      <div class="mcard-id">
        <div class="mcard-pick">
          ${pickBtn("m-type", t("typeLabel"), iname(m.profile), { args: { uid }, disabled: e.isSellsword, ic: "chevron-right" })}
          ${keywordControl(g, m, e).includes("seg") ? "" : keywordControl(g, m, e)}
        </div>
        ${keywordControl(g, m, e).includes("seg") ? keywordControl(g, m, e) : ""}
        ${stats(e.stats, { tap: { uid } })}
        <p class="costline">${costLine(m, e)}</p>
        <p>${leftHtml(leftOf(g, ev))}</p>
        ${probs(loose)}
        <div class="lists">${leftCol}</div>
      </div>
      <div class="lists">${rightCol}${treasures}</div>
    </div>
  </article>`;
}

/* ---- the stash ------------------------------------------------------------ */

function stash(g) {
  const items = g.gearStash || [];
  if (!campaignStarted(g) || !items.length) return "";
  return `<section class="sec" id="stash"><header><h2>${esc(t("stashTitle"))}</h2><span class="cnt">${items.length}</span></header><ul class="chips">` +
    items.map((s, i) => `<li><span class="chip-h"><b>${esc(iname(s.key))}</b><span class="cost">${esc(L(s.list))}</span></span>` +
      `<span>${btn("stash-give", t("givenTo"), { kind: "quiet", args: { i } })}</span></li>`).join("") + `</ul></section>`;
}

/* ---- the screen ------------------------------------------------------------ */

export function render(c) {
  const { g, ev } = c;
  if (!g || S.newForm) return newForm();
  const open = (uid) => S.open.has(uid);
  const ordered = [...g.models].sort((a, b) => (isLeaderKey(b.profile) ? 1 : 0) - (isLeaderKey(a.profile) ? 1 : 0));
  // Over-limit rule: walk the rows in shown order (leader first) with a running total of model costs;
  // a row is marked once the total including its cost exceeds the limit (it, and every row after it, pushes past).
  const limit = campaignStarted(g) ? ev.deploymentLimit : ev.budget;
  let run = 0, nOver = 0;
  const rows = ordered.map((m) => {
    const e = ev.models.find(x => x.uid === m.uid);
    run += Number(e.cost) || 0;
    const over = limit != null && run > limit && !(Number(e.cost) <= 0);
    if (over) nOver++;
    return `<li class="${open(m.uid) ? "open" : ""}">${open(m.uid) ? card(g, m, e, ev) : foldRow(m, e, over)}</li>`;
  }).join("");
  const hasLeader = g.models.some(m => isLeaderKey(m.profile));
  const anyOpen = g.models.some(m => open(m.uid));
  const own = ev.warnings.filter(w => !w.model && w.code !== "over-budget" && w.code !== "over-deployment");
  const left0 = leftOf(g, ev);
  return gatheringHead(c) +
    (left0 < 0 ? `<p class="over-row measure" role="status">${icon("triangle-alert")}<span>${esc(t("obolsOverBudget", { n: -left0 }))}</span></p>` : "") +
    (own.length ? `<div class="own">${probs(own)}</div>` : "") +
    (g.models.length ? `<ul class="models measure">${rows}</ul>` : `<div class="empty"><p class="muted">${esc(t("emptyList"))}</p></div>`) +
    (nOver && limit != null ? `<p class="over-note measure">${esc(t("overNote", { n: limit }))}</p>` : "") +
    `<div class="addrow measure">${btn("add-model", t(hasLeader ? "addModelBtn" : "addLeaderBtn"), { kind: "primary", ic: "plus", attrs: 'aria-haspopup="dialog"' })}` +
    (g.models.length > 1 ? btn("fold-all", anyOpen ? t("foldAll") : t("openAll"), { kind: "quiet", ic: anyOpen ? "chevrons-down-up" : "chevrons-up-down" }) : "") + `</div>` +
    stash(g);
}

/* ---- picker specs --------------------------------------------------------- */

const CAT_TITLE = {
  "basic-leader-traits": ["Basic leader traits", "Rasgos básicos de líder"],
  "covenant-leader-traits": ["Covenant leader traits", "Rasgos de líder de pacto"],
  "covenant-wretched-traits": ["Covenant traits", "Rasgos de pacto"],
  "wretched-undead-traits": ["Wretched Undead traits", "Rasgos de No Muertos Miserables"],
  "melee-weapons": ["Melee", "Cuerpo a cuerpo"], "ranged-weapons": ["Ranged", "A distancia"],
  "thrown-weapons": ["Thrown", "Arrojadizas"], "colossal-weapons": ["Colossal", "Colosales"],
  "armours": ["Armour", "Armaduras"], "miscellaneous-equipment": ["Equipment", "Equipo misceláneo"],
  "leaders": ["Leaders", "Líderes"], "minions": ["Minions", "Secuaces"],
};
const catTitle = (c) => (lang() === "es" ? CAT_TITLE[c]?.[1] : CAT_TITLE[c]?.[0]) || c;
const catKeys = (c) => (cat().bundle.categories[c]?.rows || []).map(r => `${c}/${slug(r.name)}`);

function itemCats(list, leader) {
  switch (list) {
    case "traits": return leader ? TRAIT_CATEGORIES : ["covenant-wretched-traits", "wretched-undead-traits"];
    case "spells": return ["spells"];
    case "weapons": return WEAPON_CATEGORIES.filter(c => c !== "thrown-weapons");
    case "armour": return ["armours"];
    case "equipment": return ["miscellaneous-equipment", "thrown-weapons"];
  }
  return [];
}

const metaOf = (k) => {
  const r = rowOf(k);
  const bits = [];
  if (r.hands) bits.push(plural("handsShort", Number(r.hands), lang()));
  const rest = pickField(r, "restrictions", lang());
  if (rest) bits.push(rest);
  if (r.school) bits.push(pickField(r, "school", lang()));
  return bits.join(" · ");
};

/** Preview for any change: totals, the model's stats before/after, problems. */
function previewOf(g, uid, apply) {
  const ev0 = baseline(g);
  const tr = trial(g, apply, uid);
  if (tr.error) return { reason: failText(tr.error), total: ev0.total, totalWas: ev0.total, delta: 0 };
  const was = ev0.models.find(x => x.uid === uid);
  const limit = campaignStarted(tr.g) ? tr.ev.deploymentLimit : tr.ev.budget;
  const over = limit != null && tr.total > limit ? tr.total - limit : 0;
  const now = tr.ev.models.find(x => x.uid === uid) || (uid ? null : tr.ev.models.find(x => !ev0.models.some(y => y.uid === x.uid)));
  return {
    delta: tr.delta, total: tr.total, totalWas: ev0.total, reason: tr.reason, over, left: limit != null ? limit - tr.total : null,
    fresh: tr.fresh.map(w => describe(w, cat(), lang())), fixed: tr.fixed.map(w => describe(w, cat(), lang())),
    statsNow: now?.stats, statsWas: was?.stats,
  };
}

function pickItem(uid, list, opener) {
  const g = working();
  const m = findModel(g, uid);
  const leader = isLeaderKey(m.profile);
  const camp = campaignStarted(g);
  const buys = GEAR.includes(list);
  const price = (k) => !buys ? null : camp ? buyPrice(g, cat(), k) : Number(rowOf(k).obols) || 0;
  const cats = itemCats(list, leader);
  const rows = [];
  if (camp) (g.gearStash || []).forEach((s, i) => { if (s.list === list) rows.push({ value: `stash|${i}`, name: iname(s.key), costText: L("free"), group: L("fromStash"), kind: "stash", meta: metaOf(s.key), rules: lines(s.key).join(" · ") }); });
  for (const c of cats) for (const k of catKeys(c)) {
    const p = price(k);
    rows.push({
      value: `${list}|${k}`, name: iname(k), cost: p, costText: p == null ? "" : p ? t("obolsN", { n: p }) : L("free"),
      group: list === "spells" ? pickField(rowOf(k), "school", lang()) : catTitle(c), kind: list === "spells" ? rowOf(k).school : c,
      meta: list === "spells" ? "" : metaOf(k), rules: lines(k).join(" · "),
    });
  }
  const kinds = [...new Map(rows.map(r => [r.kind, { value: r.kind, label: r.group }])).values()];
  openPicker({
    title: t("addTo", { what: t(ADD[list][1]), model: modelName(m) }),
    context: () => ({ name: modelName(findModel(working(), uid)), stats: baseline(working()).models.find(x => x.uid === uid)?.stats }),
    rows, kinds: list === "traits" || list === "weapons" || list === "spells" || list === "equipment" ? kinds : [],
    compare: list === "traits" || list === "equipment" ? null : (r) => (r.value.startsWith("stash|") ? null : r.value.split("|")[1]),
    preview: (v) => previewOf(working(), uid, (copy) => pickerAdd(copy, uid, v)),
    confirmLabel: (r, fx) => fx.reason ? t("addAnyway") : t("confirmAdd", { name: r.name }),
    onConfirm: (v) => commit((copy) => pickerAdd(copy, uid, v)),
  }, opener);
}

function profileRows(g, cats, current) {
  const camp = campaignStarted(g);
  return cats.flatMap(c => catKeys(c).map(k => {
    const code = k === current ? null : covenantAllows(g, k, cat());
    const p = recruitPrice(camp ? g : {}, cat(), k);
    const r = rowOf(k);
    return {
      value: k, name: iname(k), cost: p, costText: p ? t("obolsN", { n: p }) : L("free"), group: catTitle(c), kind: c,
      meta: [pickField(r, "keyword", lang()), pickField(r, "base", lang())].filter(Boolean).join(" · "),
      rules: String(pickField(r, "special_rules", lang()) || ""), current: k === current,
      blocked: code ? covenantReason(code, cat().covenant(g.covenant), cat(), lang()) : "",
    };
  }));
}

function pickType(uid, opener) {
  const g = working();
  const m = findModel(g, uid);
  const cats = isLeaderKey(m.profile) ? ["leaders"] : [categoryOf(m.profile)];
  openPicker({
    title: t("chooseType", { model: modelName(m) }),
    rows: profileRows(g, cats, m.profile),
    context: () => ({ name: modelName(findModel(working(), uid)), stats: baseline(working()).models.find(x => x.uid === uid)?.stats }),
    preview: (v) => previewOf(working(), uid, (copy) => changeProfile(copy, findModel(copy, uid), v)),
    confirmLabel: (r, fx) => fx.reason ? t("addAnyway") : t("confirmUse", { name: r.name }),
    onConfirm: (v) => commit((copy) => { const n = changeProfile(copy, findModel(copy, uid), v); return n ? { toast: fill(L("retypeCharged"), { n }) } : null; }),
  }, opener);
}

function pickModel(opener) {
  const g = working();
  const hasLeader = g.models.some(m => isLeaderKey(m.profile));
  const camp = campaignStarted(g);
  const add = (copy, k) => (camp && categoryOf(k) === "minions" ? recruit(copy, cat(), k) : addModel(copy, k));
  openPicker({
    title: t(hasLeader ? "chooseModel" : "chooseLeader"),
    rows: profileRows(g, hasLeader ? ["minions"] : ["leaders", "minions"], null),
    kinds: [],
    preview: (v) => previewOf(working(), null, (copy) => add(copy, v)),
    confirmLabel: (r, fx) => fx.reason ? t("addAnyway") : t("confirmAdd", { name: r.name }),
    onConfirm: (v) => {
      const before = new Set(working().models.map(m => m.uid));
      if (commit((copy) => { add(copy, v); })) {
        const m = working().models.find(x => !before.has(x.uid));
        if (m) { openOnly(m.uid); rerender(); document.querySelector(`[data-fk="m-name:${CSS.escape(m.uid)}"]`)?.focus(); }
      }
    },
  }, opener);
}

/* ---- stat term box -------------------------------------------------------- */

const TERM = { ap: "termAp", move: "termMove", violence: "termViolence", ranged: "termRanged", hp: "termHp" };
/** Who or what a stat change comes from, in words. */
function sourceLabel(src) {
  switch (src.type) {
    case "affinity": return `${L(src.key)} (${L("affinity")})`;
    case "manual": return src.note || L("manualEntry");
    case "malady": { const def = (cat().rules.maladies || []).find(x => x.key === src.key); return def ? pickField(def, "name", lang()) : src.key; }
    case "trait": case "lair": case "ambition": return iname(src.key);
    default: return src.key ? (cat().row(src.key) ? iname(src.key) : src.key) : src.type;
  }
}
const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

function statTerm(uid, stat, opener) {
  const g = working();
  const e = evaluate(g, cat()).models.find(x => x.uid === uid);
  const m = findModel(g, uid);
  if (!e || !m) return;
  const srcs = e.sources?.[stat] || [];
  const base = statValue(stat, e.base?.[stat]);
  openDialog({
    id: "dlg-term", title: statLabel(stat), cls: "small", opener,
    body: `<p>${esc(L(TERM[stat]))}</p><dl class="term-src"><div><dt>${esc(t("statBase"))}</dt><dd class="num">${esc(base)}</dd></div>` +
      srcs.map(x => `<div><dt>${esc(sourceLabel(x))}</dt><dd class="num">${esc(signed(x.amount))}</dd></div>`).join("") +
      `<div class="tot-row"><dt>${esc(L("total"))}</dt><dd class="num">${esc(statValue(stat, e.stats[stat]))}</dd></div></dl>` +
      (srcs.length ? "" : `<p class="muted">${esc(t("statNoSources"))}</p>`),
    foot: btn("dlg-close", L("done"), { kind: "primary", args: { dlg: "dlg-term" } }),
  });
}

/* ---- dialogs -------------------------------------------------------------- */

function editBody() {
  const g = working();
  return field("g-name", t("nameLabel"), g.name || "", { ph: t("namePh"), cls: "big" }) +
    `<div class="fld"><span class="lbl">${esc(L("covenant"))}</span>` +
    seg("g-cov", covenants().map(c => ({ value: c.key, label: iname(c.key), note: covNote(c) })), g.covenant, { label: L("covenant"), cls: "auto left" }) + `</div>` +
    `<div class="fld"><span class="lbl">${esc(L("lair"))}</span><div class="row">` +
    field("g-lair", L("lair"), g.lair?.name || "", { hideLabel: true, cls: "grow" }) +
    btn("lair-roll", L("rollLair"), { kind: "line", ic: "dices" }) + `</div></div>` +
    `<div class="fld"><span class="lbl">${esc(t("shareFiles"))}</span><div class="row">` +
    btn("share", t("shareLinkBtn"), { kind: "line", ic: "link" }) +
    btn("companion-link", t("companionBtn"), { kind: "line", ic: "copy" }) +
    btn("export", t("exportBtn"), { kind: "line", ic: "download" }) +
    btn("backup", t("backupBtn"), { kind: "line", ic: "download" }) +
    btn("queue-cards", t("queueCardsBtn"), { kind: "line", ic: "printer" }) + `</div></div>`;
}

function openEdit(opener) {
  openDialog({
    id: "dlg-edit", title: t("editGathering"), cls: "sheetlike", opener,
    body: `<div class="stack" id="edit-body">${editBody()}</div>`,
    foot: btn("dlg-close", L("done"), { kind: "primary", args: { dlg: "dlg-edit" } }),
  });
}
export const refreshEdit = () => { const b = document.getElementById("edit-body"); if (b) b.innerHTML = editBody(); };

function gatheringsBody() {
  const cur = store.current();
  const list = store.list().slice().sort((a, b) => (store.updatedAt?.(b.id) || 0) - (store.updatedAt?.(a.id) || 0));
  return `<ul class="glist">` + list.map(g => {
    const ev = evaluate(g, cat());
    return `<li class="${g.id === cur?.id ? "cur" : ""}"><div><b>${esc(g.name || t("unnamed"))}</b>` +
      `<span class="muted"> ${esc([g.covenant ? iname(g.covenant) : t("noCovenant"), tn("modelsN", g.models.length), t("obolsN", { n: ev.total })].join(" · "))}</span></div>` +
      `<div class="row">${g.id === cur?.id ? `<span class="muted sc">${esc(t("current"))}</span>` : btn("g-open", t("openG"), { kind: "line", args: { id: g.id } })}` +
      ib("g-dup", "copy", `${L("duplicate")}: ${g.name || t("unnamed")}`, { args: { id: g.id } }) +
      ib("g-del", "trash-2", `${L("delete")}: ${g.name || t("unnamed")}`, { args: { id: g.id } }) + `</div></li>`;
  }).join("") + `</ul>`;
}

function openGatherings(opener) {
  openDialog({
    id: "dlg-g", title: t("gatherings"), cls: "sheetlike", opener,
    body: `<div id="g-body">${gatheringsBody()}</div>`,
    foot: btn("import", t("importLink"), { kind: "line", ic: "upload" }) + btn("g-new", t("newTitle"), { kind: "primary", ic: "plus" }),
  });
}
const refreshGatherings = () => { const b = document.getElementById("g-body"); if (b) b.innerHTML = gatheringsBody(); };

function openPhoneMenu(opener) {
  const q = (state.queue || []).length;
  const item = (a, label, ic, args) => `<li>${btn(a, label, { kind: "quiet", ic, args, cls: "wide menu-row" })}</li>`;
  openDialog({
    id: "dlg-menu", title: t("menu"), cls: "small", opener,
    body: `<ul class="menu-list">` +
      item("nav", t("gatherings"), "chevron-right", { to: "gatherings" }) +
      item("nav", t("cards"), "chevron-right", { to: "cards" }) +
      item("nav", `${t("printQueue")} (${q})`, "printer", { to: "cards/queue" }) +
      item("settings", t("settings"), "settings") +
      item("lang", lang() === "es" ? "English" : "Español", "flag", { value: lang() === "es" ? "en" : "es" }) +
      `</ul>`,
  });
}

/* ---- fold state ----------------------------------------------------------- */

const phone = () => matchMedia("(max-width: 860px)").matches;
function openOnly(uid) { if (phone()) S.open.clear(); S.open.add(uid); }

function focusField(uid, f) {
  const sel = f === "affinity" ? `[data-fk^="m-aff:${uid}:"]` : f ? `#l-${CSS.escape(uid)}-${f}` : `#m-${CSS.escape(uid)}`;
  const el = document.querySelector(sel) || document.getElementById(`m-${uid}`);
  if (!el) return;
  el.scrollIntoView({ block: "center" });
  (el.matches("button, input") ? el : el.querySelector("button, input"))?.focus({ preventScroll: true });
}

/* ---- actions -------------------------------------------------------------- */

export const actions = {
  lfold: (d) => {
    const g = working(), m = findModel(g, d.uid), e = evaluate(g, cat()).models.find(x => x.uid === d.uid);
    const ws = m && e ? warnsAt(m, e, d.list).length : 0;
    (S.lf ||= new Map()).set(`${d.uid}:${d.list}`, !listOpen(m, d.list, ws));
    rerender();
    document.querySelector(`[data-fk="lfold:${CSS.escape(d.uid)}:${d.list}"]`)?.focus();
  },
  fold: (d) => {
    if (S.open.has(d.uid)) S.open.delete(d.uid); else openOnly(d.uid);
    rerender();
    document.querySelector(`[data-fk="fold:${CSS.escape(d.uid)}"]`)?.focus();
  },
  "fold-all": () => {
    const g = working();
    const any = g.models.some(m => S.open.has(m.uid));
    S.open.clear();
    if (!any) g.models.forEach(m => S.open.add(m.uid));
    rerender();
  },
  goto: (d) => {
    const g = working();
    const m = findModel(g, d.uid);
    const w = evaluate(g, cat()).warnings[Number(d.i)];
    S.probs = false;
    openOnly(d.uid);
    rerender();
    focusField(d.uid, m && w ? warnField(m, w) : null);
  },
  "add-model": (d, el) => pickModel(el),
  "m-pick": (d, el) => pickItem(d.uid, d.list, el),
  "m-type": (d, el) => pickType(d.uid, el),
  "m-aff": (d) => commit((g) => { findModel(g, d.uid).affinity = d.value || null; }),
  "m-mana": (d) => commit((g) => {
    const m = findModel(g, d.uid);
    m.mana = { ...m.mana, [d.aff]: Math.min(9, Math.max(0, (Number(m.mana?.[d.aff]) || 0) + Number(d.by))) };
  }, { act: "m-mana" }),
  "m-del": async (d) => {
    const g = working();
    const m = findModel(g, d.uid);
    const key = m[d.list][Number(d.i)];
    // Once the campaign has started, traits cannot be taken back (p. 17): ask first, naming it.
    if (d.list === "traits" && campaignStarted(g) &&
        !(await confirmBox(`${iname(key)}. ${L("removeTraitNote")}`, { ok: L("removeAnyway"), danger: true, title: t("removeTraitTitle", { item: iname(key) }) }))) return;
    commit((copy) => removeItem(copy, d.uid, d.list, d.i));
    toast(t("removeItem", { item: iname(key) }), { action: t("undo"), onAction: undo });
  },
  "m-menu": (d, el) => {
    const g = working();
    const k = g.models.findIndex(m => m.uid === d.uid);
    openMenu(el, [
      ...(k > 0 ? [{ act: "m-move", args: { uid: d.uid, by: -1 }, label: L("moveUp"), ic: "arrow-up" }] : []),
      ...(k < g.models.length - 1 ? [{ act: "m-move", args: { uid: d.uid, by: 1 }, label: L("moveDown"), ic: "arrow-down" }] : []),
      ...(isLeaderKey(g.models[k].profile) ? [] : [{ act: "m-dup", args: { uid: d.uid }, label: L("duplicate"), ic: "copy" }]),
      { act: "m-remove", args: { uid: d.uid }, label: L("removeModel"), ic: "trash-2", bad: true },
    ]);
  },
  "m-move": (d) => commit((g) => {
    const k = g.models.findIndex(m => m.uid === d.uid);
    const j = k + Number(d.by);
    if (j >= 0 && j < g.models.length) [g.models[k], g.models[j]] = [g.models[j], g.models[k]];
  }),
  "m-dup": (d) => commit((g) => {
    const m = findModel(g, d.uid);
    const c = structuredClone(m);
    c.uid = nextUid(g);
    g.models.splice(g.models.indexOf(m) + 1, 0, c);
  }),
  "m-remove": async (d) => {
    const g = working();
    const m = findModel(g, d.uid);
    const camp = campaignStarted(g);
    const carried = camp ? carriedBy(m) : { treasures: [], gear: [] };
    const moved = [...carried.treasures, ...carried.gear.map(x => x.key)].map(iname);
    const text = fill(L("confirmRemoveModel"), { name: modelName(m) }) + (moved.length ? " " + fill(L("confirmRemoveCarried"), { items: moved.join(", ") }) : "");
    if (!(await confirmBox(text, { ok: L("removeModel"), danger: true }))) return;
    S.open.delete(d.uid);
    commit((copy) => { if (camp) dismissModel(copy, cat(), d.uid); else copy.models = copy.models.filter(x => x.uid !== d.uid); },) &&
      toast(fill(L("confirmRemoveModel"), { name: modelName(m) }).replace(/\?$/, "").replace(/^¿/, ""), { action: t("undo"), onAction: undo });
  },
  "stash-give": (d, el) => {
    const g = working();
    openPicker({
      title: t("givenTo"),
      rows: g.models.map(m => ({ value: m.uid, name: modelName(m), costText: L("free"), meta: iname(m.profile) })),
      preview: (uid) => previewOf(working(), uid, (copy) => takeGear(copy, uid, Number(d.i))),
      confirmLabel: (r) => t("confirmUse", { name: r.name }),
      onConfirm: (uid) => commit((copy) => takeGear(copy, uid, Number(d.i))),
    }, el);
  },
  "edit-g": (d, el) => openEdit(el),
  "g-cov": (d) => { commit((g) => ({ affinity: setCovenant(g, g.covenant === d.value ? "" : d.value) })); refreshEdit(); },
  "lair-roll": () => {
    const names = cat().rules.lair_names || [];
    const pick = names[Math.floor(Math.random() * names.length)];
    if (pick) commit((g) => { g.lair = { ...g.lair, name: lang() === "es" && pick.name_es ? pick.name_es : pick.name }; });
    refreshEdit();
  },
  gatherings: (d, el) => openGatherings(el),
  "g-open": (d) => { const g = store.get(d.id); if (g) { store.save(g); S.open.clear(); } document.getElementById("dlg-g")?.close(); go("gatherings"); },
  "g-dup": (d) => { const g = store.get(d.id); if (g) { store.save(copyGathering(g, `${g.name || t("unnamed")} (2)`)); refreshGatherings(); rerender(); } },
  "g-del": async (d) => {
    const g = store.get(d.id);
    if (!g) return;
    const ok = await confirmBox(plural("confirmDelete", g.models.length, lang(), { name: g.name || t("unnamed") }), { ok: L("delete"), danger: true });
    if (!ok) return;
    const keep = structuredClone(g);
    clearUndo(g.id);
    store.remove(g.id);
    refreshGatherings(); rerender();
    toast(t("deletedG", { name: keep.name || t("unnamed") }), { action: t("undo"), onAction: () => { store.save(keep); rerender(); refreshGatherings(); } });
  },
  "g-new": () => { document.getElementById("dlg-g")?.close(); S.newForm = true; S.nf = { name: "", cov: null }; go("gatherings"); rerender(); },
  "nf-cov": (d) => { S.nf.cov = S.nf.cov === d.value ? null : d.value; rerender(); },
  "nf-cancel": () => { S.newForm = false; rerender(); },
  "nf-start": (d, el) => {
    const g = newGathering({ name: (S.nf?.name || "").trim() });
    if (S.nf?.cov) setCovenant(g, S.nf.cov);
    store.save(g);
    S.newForm = false; S.nf = null; S.open.clear();
    go("gatherings");
    // Nothing opens by itself: the list shows, with "Add your leader" ready to press.
    document.querySelector('[data-act="add-model"]')?.focus();
  },
  "stat-term": (d, el) => statTerm(d.uid, d.stat, el),
  sample: () => {
    const { gathering: sample } = fromAppJson(JSON.parse(SAMPLE_JSON), cat());
    sample.name ||= t("sampleName");
    store.save(sample);
    S.newForm = false; S.open.clear();
    go("gatherings");
  },
  menu: (d, el) => openPhoneMenu(el),
  nav: (d) => { document.getElementById("dlg-menu")?.close(); go(d.to); },
  print: () => go(location.hash.startsWith("#cards") ? "cards/queue" : "gatherings/roster"),
};

export const inputs = {
  "nf-name": (v) => { (S.nf ||= { name: "", cov: null }).name = v; },
  "m-name": (v, d) => commit((g) => { findModel(g, d.uid).name = v.trim(); }),
  "g-name": (v) => { commit((g) => { g.name = v.trim(); }); },
  "g-lair": (v) => { commit((g) => { g.lair = { ...g.lair, name: v.trim() }; }); },
};
