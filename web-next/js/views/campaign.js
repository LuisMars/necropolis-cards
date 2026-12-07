/**
 * Campaign screen (#gatherings/campaign): start, treasury and next battle,
 * treasures and stash, ambitions, the Bazaar, lair upgrades, model
 * improvements, battle log, next scenario, history. The after-battle wizard
 * is campaign-wizard.js. The logic is the old builder-campaign.js's, mapped
 * to engine calls in web/js/builder/campaign.js; every change is one commit.
 */
import { campaignStarted, lairMods, treasureKind } from "../../../web/js/builder/rules.js";
import {
  startCampaign, setTreasury, setDeploymentBase, hireSellsword, freeSellsword, buyUpgrade, refundUpgrade,
  moveTreasure, giveTreasure, addBattle, removeBattle, addManualEntry, removeLedgerEntry, takeGear,
  sellStashedGear, discardStashedGear, sellValue, undoAmbition, today, deployCosts, payDeployment, greaterOwed,
  getPendingTreasure, setPendingTreasure, rollTreasure,
} from "../../../web/js/builder/campaign.js";
import { maladiesOf } from "../../../web/js/builder/ledger.js";
import { covenantAllows } from "../../../web/js/builder/rules.js";
import { pickField } from "../../../web/js/i18n.js";
import { covenantReason, plural } from "../../../web/js/builder/messages.js";
import { esc, icon, btn, ib, seg, pickBtn, check, field, note, stepper } from "../ui.js";
import { t, tn, lang, addWords } from "../words.js";
import { cat, working, render as rerender } from "../app.js";
import { gatheringHead } from "./build.js";
import { openPicker } from "./picker.js";
import {
  CP, section, iname, modelTitle, rowOf, catRows, fieldOf, rules, plain, obolsText, isSellsword, isLeader, catTitle, cc, undoToast,
  pendingBlock, pendingActions, askDeployment, deployNote, openForm, redrawForm, formActions, formInputs, previewOf, pickRecipient,
} from "./campaign-common.js";
import { ambitionsBody, ambitionActions } from "./campaign-ambitions.js";
import { bazaarBody, scenarioBody, scenarioCount, bazaarActions, bazaarInputs, scenarioRows } from "./campaign-bazaar.js";
import { openWizard, refreshWizard, wizardOpen, wizardActions, wizardInputs } from "./campaign-wizard.js";

addWords({
  cpUnlockH: ["A campaign unlocks", "Una campaña desbloquea"],
  cpUnlock1: ["A treasury of obols and the Bazaar, where you buy and sell gear", "Una tesorería de óbolos y el Bazar, donde compras y vendes equipo"],
  cpUnlock2: ["After-battle steps: maladies for the fallen, rewards for the victors", "Pasos tras la batalla: dolencias para los caídos y recompensas para los vencedores"],
  cpUnlock3: ["Ambitions to chase, each with a reward when achieved", "Ambiciones que perseguir, cada una con su recompensa"],
  cpUnlock4: ["Lair upgrades that grow your base", "Mejoras de la Guarida que hacen crecer tu base"],
  cpUnlock5: ["A battle log and history of every game", "Un registro de batallas y la historia de cada partida"],
});

/* ---- transactions ("since the last battle") -------------------------------- */

function txList(g, list) {
  if (!list?.length) return "";
  return `<ul class="cp-tx">${list.map(x => {
    const found = x.uid ? g.models.find(m => m.uid === x.uid) : null;
    const m = found && !(x.item === found.profile && !found.name) ? found : null;
    const what = x.item ? (cat().row(x.item) ? iname(x.item)
      : pickField((cat().rules.maladies || []).find(y => y.key === x.item) || {}, "name", lang()) || x.item) : "";
    const n = Number(x.obols) || 0;
    return `<li><span>${esc(t(`tx-${x.type}`))}</span><span class="cp-tx-what">${esc(what || x.note || "")}${m ? ` <small>${esc(modelTitle(m))}</small>` : ""}</span>` +
      `<b class="num">${esc(n > 0 ? `+${t("obolsN", { n })}` : n < 0 ? `-${t("obolsN", { n: -n })}` : t("free"))}</b></li>`;
  }).join("")}</ul>`;
}

/* ---- Treasury and next battle --------------------------------------------------- */

function treasurySection(g, ev) {
  const lm = lairMods(g, cat());
  const base = g.deploymentLimit ?? cat().rules.gathering?.deployment_limit ?? 350;
  const free = freeSellsword(g);
  const anyDep = ev.models.some(e => e.isSellsword);
  const rows = g.models.map((m, i) => {
    const e = ev.models[i];
    const sw = e.isSellsword;
    const dep = sw ? Number(cat().row(m.profile)?.deploy_obols) || 0 : 0;
    const on = (m.status || "active") === "active";
    return `<li class="cp-dep">${check("cp-field", t("cpFieldCheck", { name: modelTitle(m) }), on, { args: { uid: m.uid } }).replace(`<span>${esc(t("cpFieldCheck", { name: modelTitle(m) }))}</span>`, `<span>${esc(modelTitle(m))}${sw ? ` <i class="cp-tag">${esc(t("sellsword"))}</i>` : ""}</span>`)}` +
      `<span class="num">${esc(obolsText(e.cost))}</span>${anyDep ? `<span class="num">${esc(sw ? obolsText(dep) : t("free"))}</span>` : ""}</li>`;
  }).join("");
  const fresh = free && !g.campaign.freeRabbleUsed;
  return `<div class="cp-two">
      ${field("cp-treasury", t("cpTreasuryF"), Number(g.treasury) || 0, { type: "text", unit: t("obols"), attrs: 'inputmode="numeric"' })}
      ${field("cp-base", t("cpDeployBase"), base, { type: "text", unit: t("obols"), attrs: 'inputmode="numeric"' })}
    </div>
    ${lm.deployment ? `<p class="muted">${esc(t("cpLairBonus", { n: lm.deployment }))}</p>` : ""}
    ${check("cp-opp", t("oppHigher"), !!g.campaign.opponentHigher)}
    ${free ? `<p class="muted">${esc(t("freeSellsword"))}</p>` : ""}
    <div class="cp-deps${anyDep ? "" : " one"}"><div class="cp-dep head" aria-hidden="true"><span>${esc(t("cpColModel"))}</span><span>${esc(t("cpColCost"))}</span>${anyDep ? `<span>${esc(t("cpColDeploy"))}</span>` : ""}</div>
      <ul>${rows}</ul></div>
    <div class="row">${btn("cp-hire", t("cpHireBtn"), { kind: "line", ic: "user-plus", attrs: 'aria-haspopup="dialog"' })}` +
    (fresh ? btn("cp-rabble", t("cpRabbleBtn"), { kind: "line" }) : "") + `</div>` +
    (g.campaign.transactions.length ? `<h3 class="cp-sub">${esc(t("cpSinceLast"))}</h3>${txList(g, g.campaign.transactions)}` : "");
}

/* ---- Treasures and stash ------------------------------------------------------------ */

function treasureRow(k, who, act, args, extra = "") {
  const kind = treasureKind(cat(), k);
  return `<li><div class="cp-row-main"><b>${esc(iname(k))}</b><span class="cp-tag">${esc(t(kind === "greater" ? "greaterT" : "minorT"))}</span>` +
    `<span class="muted">${esc(rules(k))}</span></div>` +
    `<div class="cp-row-act">${btn("cp-t-move", t("cpMoveBtn"), { kind: "line", args, attrs: `aria-haspopup="dialog" aria-label="${esc(t("cpMoveTitle", { name: iname(k) }))}"` })}` +
    ib("cp-t-del", "trash-2", t("cpRemoveT", { name: iname(k) }), { args }) + extra + `</div></li>`;
}

function treasuresSection(g) {
  const holders = [[null, t("cpStashHolder"), g.stash || []], ...g.models.map(m => [m.uid, t("cpTHolder", { name: modelTitle(m) }), m.treasures || []])]
    .filter(([, , list]) => list.length);
  const gear = (g.gearStash || []).map((e, n) => {
    const v = sellValue(cat(), e.key);
    return `<li><div class="cp-row-main"><b>${esc(iname(e.key))}</b><span class="cp-tag">${esc(t(e.list))}</span><span class="muted">${esc(rules(e.key))}</span></div>` +
      `<div class="cp-row-act">${btn("cp-g-give", t("givenTo"), { kind: "line", args: { i: n }, attrs: 'aria-haspopup="dialog"' })}` +
      (v > 0 ? btn("cp-g-sell", t("cpSellRow", { n: v }), { kind: "quiet", args: { i: n } }) : "") +
      ib("cp-g-del", "trash-2", t("cpRemoveT", { name: iname(e.key) }), { args: { i: n } }) + `</div></li>`;
  }).join("");
  return pendingBlock(g) +
    (holders.length ? holders.map(([uid, title, list]) => `<h3 class="cp-sub">${esc(title)}</h3><ul class="cp-rows">${list.map((k, n) => treasureRow(k, title, "cp-t-move", { from: uid || "", i: n })).join("")}</ul>`).join("")
      : `<p class="muted">${esc(t("cpNoTreasures"))}</p>`) +
    `<div class="row">${btn("cp-t-roll", t("cpRollMinor"), { kind: "line", ic: "dices", args: { kind: "minor" } })}` +
    btn("cp-t-roll", t("cpRollGreater"), { kind: "line", ic: "dices", args: { kind: "greater" } }) +
    btn("cp-t-add", t("cpAddTreasure"), { kind: "line", ic: "plus", attrs: 'aria-haspopup="dialog"' }) + `</div>` +
    (gear ? `<h3 class="cp-sub">${esc(t("cpGearStash"))}</h3><p class="muted">${esc(t("gearStashHint"))}</p><ul class="cp-rows">${gear}</ul>` : "");
}

/* ---- Lair upgrades -------------------------------------------------------------------- */

function upgradesSection(g) {
  const owned = new Set(g.lair.upgrades);
  return `<ul class="cp-rows">` + catRows("lair-upgrades").map(([k, r]) => `<li><div class="cp-row-main"><b>${esc(iname(k))}</b>` +
    `<span class="num muted">${esc(obolsText(Number(r.obols) || 0))}</span><span class="muted">${esc(fieldOf(k, "effect"))}</span></div>` +
    `<div class="cp-row-act">${owned.has(k)
      ? `<span class="cp-tag">${icon("check")}${esc(t("owned"))}</span>${btn("cp-up-refund", t("refundUpgrade"), { kind: "quiet", args: { key: k }, attrs: `aria-label="${esc(t("cpRefund", { name: iname(k) }))}"` })}`
      : btn("cp-up-buy", t("cpBuyUp", { n: Number(r.obols) || 0 }), { kind: "line", args: { key: k }, attrs: `aria-label="${esc(`${t("buy")} ${iname(k)}: ${t("obolsN", { n: Number(r.obols) || 0 })}`)}"` })}</div></li>`).join("") + `</ul>`;
}

/* ---- Model improvements ------------------------------------------------------------------- */

const signed = (n) => (n > 0 ? `+${n}` : `${n}`);
function sourceLabel(src) {
  switch (src.type) {
    case "affinity": return `${t(src.key)} (${t("affinity")})`;
    case "manual": return src.note || t("manualEntry");
    case "trait": case "lair": case "ambition": return iname(src.key);
    case "malady": { const def = (cat().rules.maladies || []).find(m => m.key === src.key); return def ? pickField(def, "name", lang()) : src.key; }
    default: return src.key || src.type;
  }
}
const IMPR = ["ambition", "malady", "manual", "lair"];

function improvementsSection(g, ev) {
  const shown = (st, v) => (v == null ? t("cpNone") : st === "violence" || st === "ranged" ? `${v}+` : st === "move" ? `${v}″` : String(v));
  const unchanged = [];
  const blocks = g.models.map((m, i) => {
    const e = ev.models[i];
    if (e.isSellsword) return "";
    if (!Object.values(e.sources || {}).flat().some(x => IMPR.includes(x.type))) { unchanged.push(modelTitle(m)); return ""; }
    const stats = ["ap", "move", "violence", "ranged", "hp", ...(e.isLeader ? ["mana", "spells"] : [])];
    const final = { ...e.stats, mana: e.mana, spells: e.spellsAllowed };
    const capped = new Set(e.warnings.filter(w => w.code === "improvement-cap").map(w => w.params.stat));
    const lines = stats.filter(st => (e.sources[st] || []).length).map(st => {
      const chips = (e.sources[st] || []).map(src => {
        const when = src.battle ? ` <small>${esc(t("battle"))} ${src.battle}</small>` : "";
        const name = sourceLabel(src);
        const del = src.type === "manual" ? ib("cp-led-del", "x", t("cpChangeDel", { name }), { args: { uid: m.uid, id: src.id } }) : "";
        return `<span class="cp-src ${src.amount > 0 ? "up" : "down"}">${esc(signed(src.amount))} ${esc(name)}${when}${del}</span>`;
      }).join("");
      const base = st === "mana" || st === "spells" ? "" : shown(st, e.base[st]);
      return `<div class="cp-st${capped.has(st) ? " over" : ""}"><b>${esc(t(st))}</b><span class="num">${esc(base)}</span><span class="cp-chips">${chips}</span><b class="num">${esc(shown(st, final[st]))}</b></div>`;
    }).join("");
    return `<div class="cp-ledger"><h3 class="cp-sub">${esc(modelTitle(m))}</h3>` +
      `<div class="cp-st head" aria-hidden="true"><span>${esc(t("cpColStat"))}</span><span>${esc(t("cpColBase"))}</span><span>${esc(t("cpColChanges"))}</span><span>${esc(t("cpColTotal"))}</span></div>${lines}</div>`;
  }).join("");
  return `<p class="muted">${esc(t("improvementsHint"))}</p>${blocks}` +
    (unchanged.length ? `<p class="muted">${esc(t("cpNoChanges", { names: unchanged.join(", ") }))}</p>` : "") +
    `<div class="row">${btn("cp-led-add", t("cpAddChange"), { kind: "line", ic: "plus", attrs: 'aria-haspopup="dialog"' })}</div>`;
}

const STAT_OPTS = ["ap", "move", "violence", "ranged", "hp", "mana", "spells"];
function changeForm(opener) {
  const g = working();
  const first = g.models.find(m => !isSellsword(m));
  openForm({
    title: t("cpChangeTitle"), okLabel: t("cpAddChange"),
    v: { uid: first?.uid || "", stat: "hp", amount: 1, note: "" },
    draw: (v) => {
      const m = g.models.find(x => x.uid === v.uid);
      return pickBtn("cpf-pick", t("cpChangeModel"), m ? modelTitle(m) : t("cpChooseModel"), { args: { key: "uid" }, ic: "chevron-right" }) +
        `<div class="fld"><span class="lbl">${esc(t("cpChangeStat"))}</span>` +
        seg("cpf-set", STAT_OPTS.map(s => ({ value: s, label: t(s) })), v.stat, { label: t("cpChangeStat"), args: { key: "stat" }, cls: "auto" }) + `</div>` +
        `<div class="fld"><span class="lbl">${esc(t("cpChangeAmount"))}</span>${stepper("cpf-step", v.amount, { label: t("cpChangeAmount"), min: -9, max: 9, args: { key: "amount", min: -9, max: 9 } })}</div>` +
        field("cpf-text", t("cpChangeWhy"), v.note, { args: { key: "note" }, ph: t("cpChangeWhyPh") });
    },
    valid: (v) => !!v.uid && !!v.amount && !!v.note.trim(),
    pick: (key, el, set) => openPicker({
      title: t("cpChangeModel"), rows: g.models.filter(m => !isSellsword(m)).map(m => ({ value: m.uid, name: modelTitle(m), costText: "", meta: iname(m.profile) })),
      confirmLabel: (r) => t("confirmUse", { name: r.name }), onConfirm: set,
    }, el),
    ok: (v) => cc((c) => { addManualEntry(c, v.uid, v.stat, v.amount, v.note.trim()); return { toast: t("cpAddChange"), undo: true }; }),
  }, opener);
}

/* ---- Battle log --------------------------------------------------------------------------- */

function logSection(g) {
  const entries = g.history.map((e, n) => [e, n]).reverse().map(([e, n]) => {
    const scn = [e.environment, e.mission, e.omen].filter(Boolean).map(iname).join(", ");
    return `<li><div class="cp-row-main"><b>${esc(t("cpBattleN", { n: n + 1 }))}</b>` +
      `<span>${esc([e.date, e.result ? t(e.result) : "", t("cpObolsGained", { n: e.obols || 0 })].filter(Boolean).join(", "))}</span>` +
      (scn ? `<span class="muted">${esc(scn)}</span>` : "") + (e.notes ? `<span class="muted">${esc(e.notes)}</span>` : "") +
      txList(g, e.transactions) + `</div>` +
      `<div class="cp-row-act">${ib("cp-log-del", "trash-2", t("cpLogDel", { n: n + 1 }), { args: { i: n } })}</div></li>`;
  }).join("");
  return `<div class="row">${btn("cp-log-add", t("cpLogBtn"), { kind: "line", ic: "plus", attrs: 'aria-haspopup="dialog"' })}</div>` +
    (entries ? `<ul class="cp-rows">${entries}</ul>` : `<p class="muted">${esc(t("cpNoBattles"))}</p>`);
}

function logForm(opener) {
  const pickers = { environment: "environments", mission: "missions", omen: "dread-omens" };
  const lab = { environment: "environment", mission: "mission", omen: "omen" };
  openForm({
    title: t("cpLogTitle"), okLabel: t("cpLogSave"),
    v: { date: today(), environment: null, mission: null, omen: null, result: "win", obols: "0", notes: "" },
    draw: (v) => `${field("cpf-text", t("cpFieldDate"), v.date, { args: { key: "date" }, type: "date" })}
      <div class="cp-three">${Object.keys(pickers).map(k => pickBtn("cpf-pick", t(lab[k]), v[k] ? iname(v[k]) : t("cpNone"), { args: { key: k } })).join("")}</div>
      <div class="fld"><span class="lbl">${esc(t("result"))}</span>${seg("cpf-set", ["win", "loss", "draw"].map(r => ({ value: r, label: t(r) })), v.result, { label: t("result"), args: { key: "result" } })}</div>
      ${field("cpf-text", t("cpFieldObols"), v.obols, { args: { key: "obols" }, unit: t("obols"), attrs: 'inputmode="numeric"' })}
      ${field("cpf-text", t("cpFieldNotes"), v.notes, { args: { key: "notes" } })}${deployNote(working())}`,
    valid: () => true,
    pick: (key, el, set) => openPicker({
      title: t("cpChooseFor", { what: t(lab[key]).toLowerCase() }), rows: scenarioRows(pickers[key]), kinds: [],
      confirmLabel: (r) => t("confirmUse", { name: r.name }), onConfirm: set,
    }, el),
    ok: async (v) => {
      const how = await askDeployment(working());
      if (!how) return false;
      cc((g) => {
        if (how === "pay") payDeployment(g, cat());
        addBattle(g, { date: v.date, environment: v.environment, mission: v.mission, omen: v.omen, result: v.result, obols: parseInt(v.obols, 10) || 0, notes: v.notes.trim() }, cat());
        return { toast: t("cpLogSave"), undo: true };
      });
      return true;
    },
  }, opener);
}

addWords({ cpNoInactive: ["No ambition has progress that is waiting.", "Ninguna ambición tiene progreso pendiente."] });

/* ---- History ------------------------------------------------------------------------------- */

function historySection(g) {
  const mal = g.models.flatMap(m => maladiesOf(m, cat().rules).map(x => {
    const def = (cat().rules.maladies || []).find(d => d.key === x.key) || {};
    return `<li>${esc(modelTitle(m))}: <b>${esc(pickField(def, "name", lang()) || x.key)}</b>${x.stat ? ` (${esc(t(x.stat))})` : ""}` +
      `${x.date ? `, ${esc(x.date)}` : ""}${x.battle ? `, ${esc(t("battle"))} ${x.battle}` : ""}</li>`;
  })).join("");
  const inactive = Object.entries(g.ambitions.progress || {}).filter(([k, n]) => n > 0 && !g.ambitions.active.includes(k))
    .map(([k, n]) => `<li><div class="cp-row-main"><b>${esc(iname(k))}</b><span class="muted num">${n} / ${Number(rowOf(k).goal) || 1}</span></div>` +
      `<div class="cp-row-act">${btn("cp-amb-activate", t("makeActive"), { kind: "line", args: { key: k }, attrs: `aria-label="${esc(t("cpMakeActive", { name: iname(k) }))}"` })}</div></li>`).join("");
  return `<h3 class="cp-sub">${esc(t("cpMaladiesH"))}</h3>${mal ? `<ul class="cp-plain">${mal}</ul>` : `<p class="muted">${esc(t("cpNoMaladies"))}</p>`}` +
    `<h3 class="cp-sub">${esc(t("cpInactiveH"))}</h3>${inactive ? `<ul class="cp-rows">${inactive}</ul>` : `<p class="muted">${esc(t("cpNoInactive"))}</p>`}`;
}

/* ---- the screen ------------------------------------------------------------------------------- */

export function render(c) {
  const { g, ev } = c;
  if (!g) return "";
  const head = gatheringHead(c);
  if (!campaignStarted(g)) {
    const left = (ev.budget ?? 0) - ev.total;
    return head + `<section class="cp-start measure"><p class="lead">${esc(t("cpNotStarted", { n: left }))}</p>` +
      `<h2 class="cp-sub">${esc(t("cpUnlockH"))}</h2><ul class="cp-unlock">${["cpUnlock1", "cpUnlock2", "cpUnlock3", "cpUnlock4", "cpUnlock5"].map(k => `<li>${icon("check")}<span>${esc(t(k))}</span></li>`).join("")}</ul>` +
      `<div class="row">${btn("cp-start", t("startCampaign"), { kind: "primary" })}${btn("cp-start-built", t("cpBuilt"), { kind: "line" })}</div></section>`;
  }
  const a = g.campaign.afterBattle;
  const wizard = `<div class="cp-lead row measure">${btn("cp-wizard", t("afterBattle"), { kind: "primary", ic: "swords", attrs: 'aria-haspopup="dialog"' })}` +
    (a ? `<span class="muted">${esc(t("cpInProgress", { n: Math.min(6, (Number(a.step) || 0) + 1) }))}</span>` : `<span class="muted">${esc(t("afterBattleLead"))}</span>`) + `</div>`;
  const treasuresCount = (g.stash.length + g.models.reduce((n, m) => n + (m.treasures || []).length, 0)) || "";
  const changes = ev.models.reduce((n, e) => n + Object.values(e.sources || {}).flat().filter(x => ["ambition", "malady", "manual"].includes(x.type)).length, 0);
  const left = [
    section("treasury", t("cpTreasuryHead"), "", treasurySection(g, ev)),
    section("treasures", t("cpTreasuresHead"), treasuresCount ? String(treasuresCount) : "", treasuresSection(g)),
    section("ambitions", t("cpAmbHead"), `${g.ambitions.active.length} / 4`, ambitionsBody(g)),
  ].join("");
  const right = [
    section("bazaar", t("cpBazaarHead"), "", bazaarBody(g)),
    section("upgrades", t("cpUpgradesHead"), g.lair.upgrades.length ? t("cpOwnedN", { n: g.lair.upgrades.length }) : "", upgradesSection(g)),
    section("improvements", t("cpImprHead"), changes ? tn("cpImprChanges", changes) : "", improvementsSection(g, ev)),
    section("log", t("cpLogHead"), g.history.length ? String(g.history.length) : "", logSection(g)),
    section("scenario", t("cpScnHead"), scenarioCount(g), scenarioBody(g)),
    section("history", t("cpHistHead"), "", historySection(g)),
  ].join("");
  return head + wizard + `<div class="cp-cols measure">${left}${right}</div>`;
}

export function after(c) { if (wizardOpen()) refreshWizard(c); }

/* ---- actions ----------------------------------------------------------------------------------- */

const TREASURE_CATS = ["minor-treasures", "greater-treasures", "potions", "throwing-pots"];

export const actions = {
  ...pendingActions, ...ambitionActions, ...bazaarActions, ...wizardActions, ...formActions,
  "cp-fold": (d, el) => { if (!CP.shut.delete(d.id)) CP.shut.add(d.id); rerender(); document.querySelector(`[data-fk="cp-fold:${d.id}"]`)?.focus(); },
  "cp-start": () => cc((g) => { startCampaign(g, cat()); }),
  "cp-start-built": () => cc((g) => { startCampaign(g, cat(), { alreadyBuilt: true }); }),
  "cp-wizard": (d, el) => openWizard(el),
  "cp-hire": (d, el) => {
    const g = working();
    const rows = catRows("sellswords").filter(([, r]) => r.obols != null).map(([k, r]) => {
      const code = covenantAllows(g, k, cat());
      return {
        value: k, name: iname(k), cost: Number(r.obols) || 0, costText: obolsText(Number(r.obols) || 0), group: catTitle("sellswords"),
        meta: t("cpHireMeta", { n: Number(r.deploy_obols) || 0 }), rules: plain(String(pickField(r, "special_rules", lang()) || "").trim()),
        blocked: code ? covenantReason(code, cat().covenant(g.covenant), cat(), lang()) : "",
      };
    });
    openPicker({
      title: t("cpHireTitle"), rows, kinds: [],
      preview: (k) => previewOf(working(), null, (copy) => { hireSellsword(copy, k, cat()); }),
      confirmLabel: (r, fx) => (fx.reason ? t("addAnyway") : t("cpHireConfirm", { name: r.name })),
      onConfirm: (k) => cc((c) => { hireSellsword(c, k, cat()); return { toast: t("cpHireConfirm", { name: iname(k) }), undo: true }; }),
    }, el);
  },
  "cp-rabble": () => cc((g) => { hireSellsword(g, "sellswords/desperate-rabble", cat(), { free: true }); }),
  "cp-up-buy": (d) => cc((g) => { buyUpgrade(g, d.key, cat()); return { toast: `${t("buy")} ${iname(d.key)}`, undo: true }; }),
  "cp-up-refund": (d) => cc((g) => { refundUpgrade(g, d.key, cat()); return { toast: t("cpRefunded", { name: iname(d.key) }), undo: true }; }),
  "cp-t-roll": (d) => cc((g) => { setPendingTreasure(g, { kind: d.kind, choices: rollTreasure(cat(), d.kind) }); }),
  "cp-t-add": (d, el) => {
    const rows = TREASURE_CATS.flatMap(c_ => catRows(c_).map(([k]) => ({ value: k, name: iname(k), costText: "", group: catTitle(c_), kind: c_, rules: rules(k) })));
    openPicker({
      title: t("cpAddTreasureT"), rows, kinds: TREASURE_CATS.map(c_ => ({ value: c_, label: catTitle(c_) })),
      confirmLabel: (r) => t("confirmAdd", { name: r.name }),
      onConfirm: (k) => cc((g) => { giveTreasure(g, k, null); }),
    }, el);
  },
  "cp-t-move": (d, el) => {
    const g = working();
    const from = d.from || null;
    const key = (from ? g.models.find(m => m.uid === from).treasures : g.stash)[Number(d.i)];
    pickRecipient({
      title: t("cpMoveTitle", { name: iname(key) }), from, key, confirm: "cpMoveConfirm", opener: el,
      apply: (copy, to) => { moveTreasure(copy, from, Number(d.i), to); },
    });
  },
  "cp-t-del": (d) => cc((g) => {
    const from = d.from || null;
    const list = from ? g.models.find(m => m.uid === from).treasures : g.stash;
    const [k] = list.splice(Number(d.i), 1);
    return { toast: t("cpRemoveT", { name: iname(k) }), undo: true };
  }),
  "cp-g-give": (d, el) => {
    const g = working();
    openPicker({
      title: t("givenTo"),
      rows: g.models.filter(m => !isSellsword(m)).map(m => ({ value: m.uid, name: modelTitle(m), costText: obolsText(0), meta: iname(m.profile) })),
      preview: (uid) => previewOf(working(), uid, (copy) => takeGear(copy, uid, Number(d.i))),
      confirmLabel: (r) => t("cpGiveConfirm", { name: r.name }),
      onConfirm: (uid) => cc((c) => { takeGear(c, uid, Number(d.i)); }),
    }, el);
  },
  "cp-g-sell": (d) => cc((g) => { sellStashedGear(g, cat(), Number(d.i)); return { toast: t("cpSold"), undo: true }; }),
  "cp-g-del": (d) => cc((g) => { discardStashedGear(g, Number(d.i)); return { toast: t("discard"), undo: true }; }),
  "cp-log-add": (d, el) => logForm(el),
  "cp-log-del": (d) => cc((g) => { removeBattle(g, Number(d.i)); return { toast: t("cpLogDeleted", { n: Number(d.i) + 1 }), undo: true }; }),
  "cp-led-add": (d, el) => changeForm(el),
  "cp-led-del": (d) => cc((g) => { removeLedgerEntry(g, d.uid, d.id); return { toast: t("remove"), undo: true }; }),
};

export const inputs = {
  ...bazaarInputs, ...wizardInputs, ...formInputs,
  "cp-treasury": (v) => cc((g) => { setTreasury(g, v); }),
  "cp-base": (v) => cc((g) => { setDeploymentBase(g, v); }),
  "cp-opp": (v) => cc((g) => { g.campaign.opponentHigher = !!v; }),
  "cp-field": (v, d) => cc((g) => { g.models.find(m => m.uid === d.uid).status = v ? "active" : "reserve"; }),
};
