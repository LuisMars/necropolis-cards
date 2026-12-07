/**
 * Campaign screen: what its modules share. Words, small helpers, the one
 * piece of screen state (CP), the section block, the treasure that waits to
 * be taken, the recipient picker and a small form dialog.
 */
import { pickField } from "../../../web/js/i18n.js";
import { slug } from "../../../web/js/builder/catalog.js";
import { evaluate, treasureKind } from "../../../web/js/builder/rules.js";
import {
  ensureCampaign, giveTreasure, moveTreasure, greaterOwed, treasureTable, rollTreasure,
  getPendingTreasure, setPendingTreasure, deployCosts,
} from "../../../web/js/builder/campaign.js";
import { itemName, fill } from "../../../web/js/builder/messages.js";
import { ruleLines } from "../../../web/js/builder/rulehelp.js";
import { esc, icon, btn, ib, note, openDialog, closeDialog, toast } from "../ui.js";
import { t, tn, lang, addWords } from "../words.js";
import { cat, commit, working, undo, failText } from "../app.js";
import { trial } from "../edits.js";
import { describe } from "../../../web/js/builder/messages.js";
import { openPicker } from "./picker.js";

addWords({
  cpNotStarted:   ["Your gathering has {n} obols left of its 300. Starting the campaign turns them into your treasury, and from then on gear and minions cost Bazaar prices.",
                   "A tu Séquito le quedan {n} óbolos de los 300. Al empezar la campaña pasan a tu tesorería, y desde entonces el equipo y los secuaces cuestan precios del Bazar."],
  cpBuilt:        ["I already built this", "Ya lo tengo montado"],
  cpInProgress:   ["After the battle in progress: step {n} of 6", "Después de la batalla en curso: paso {n} de 6"],
  cpFoldOpen:     ["Open {name}", "Abrir {name}"],
  cpFoldShut:     ["Fold {name}", "Plegar {name}"],
  cpTreasuryHead: ["Treasury and next battle", "Tesorería y próxima batalla"],
  cpTreasuryF:    ["Treasury", "Tesorería"],
  cpDeployBase:   ["Deployment limit base", "Base del límite de despliegue"],
  cpLairBonus:    ["+{n} from lair upgrades and ambitions", "+{n} de mejoras de Guarida y ambiciones"],
  cpDeployed:     ["{n} of {max} obols deployed", "{n} de {max} óbolos desplegados"],
  cpColModel:     ["Model", "Miniatura"],
  cpColCost:      ["Cost", "Coste"],
  cpColDeploy:    ["Deploy cost", "Coste de despliegue"],
  cpFieldCheck:   ["Deploy {name}", "Desplegar {name}"],
  cpHireBtn:      ["Hire a sellsword", "Contratar un secuaz a sueldo"],
  cpHireTitle:    ["Hire a sellsword", "Contratar un secuaz a sueldo"],
  cpHireMeta:     ["deploy {n} obols each battle", "despliegue {n} óbolos por batalla"],
  cpHireConfirm:  ["Hire {name}", "Contratar {name}"],
  cpRabbleBtn:    ["Take the free Desperate Rabble", "Tomar la Chusma Desesperada gratis"],
  cpSinceLast:    ["Since the last battle", "Desde la última batalla"],
  cpNone:         ["none", "ninguno"],
  cpSold:         ["Sold", "Vendido"],
  cpTreasuresHead:["Treasures and stash", "Tesoros y almacén"],
  cpTHolder:      ["Carried by {name}", "Lleva {name}"],
  cpStashHolder:  ["In the stash", "En el almacén"],
  cpGearStash:    ["Gear stash", "Almacén de equipo"],
  cpMoveTo:       ["Move {name}", "Mover {name}"],
  cpMoveBtn:      ["Move to…", "Mover a…"],
  cpMoveTitle:    ["Move {name} to", "Mover {name} a"],
  cpMoveConfirm:  ["Move to {name}", "Mover a {name}"],
  cpGiveConfirm:  ["Give to {name}", "Dar a {name}"],
  cpGiveTitle:    ["Give {name} to", "Dar {name} a"],
  cpRemoveT:      ["Remove {name}", "Quitar {name}"],
  cpSellFor:      ["Sell for {n} obols", "Vender por {n} óbolos"],
  cpSellRow:      ["Sell +{n}", "Vender +{n}"],
  cpAddTreasure:  ["Add a treasure", "Añadir un tesoro"],
  cpAddTreasureT: ["Add a treasure", "Añadir un tesoro"],
  cpRollMinor:    ["Roll a minor treasure", "Tirar un tesoro menor"],
  cpRollGreater:  ["Roll a greater treasure", "Tirar un tesoro mayor"],
  cpNoTreasures:  ["No treasures yet. Roll one, or add one from a scenario or a house rule.", "Aún no hay tesoros. Tira uno, o añade uno de un escenario o regla de la casa."],
  cpPendingHead:  ["Treasure to take: {kind}", "Tesoro por tomar: {kind}"],
  cpReroll:       ["Roll again", "Tirar otra vez"],
  cpFromTable:    ["Choose from the table", "Elegir de la tabla"],
  cpTake:         ["Take {name}", "Tomar {name}"],
  cpTableTitle:   ["Treasure table: {kind}", "Tabla de tesoros: {kind}"],
  cpOwed:         ["{n} greater treasure owed by your ambitions", "{n} tesoro mayor que te deben tus ambiciones"],
  cpOwedPl:       ["1 greater treasure owed by your ambitions|{n} greater treasures owed by your ambitions", "1 tesoro mayor que te deben tus ambiciones|{n} tesoros mayores que te deben tus ambiciones"],
  cpAmbHead:      ["Ambitions", "Ambiciones"],
  cpAmbCount:     ["{a} of 4 active, {c} completed", "{a} de 4 activas, {c} completadas"],
  cpAmbAdd:       ["Add an ambition", "Añadir una ambición"],
  cpAmbFull:      ["Four ambitions are active. Complete or drop one to add another.", "Hay cuatro ambiciones activas. Completa o abandona una para añadir otra."],
  cpAmbNone:      ["No active ambitions.", "No hay ambiciones activas."],
  cpAmbProgress:  ["Progress {name}", "Progreso {name}"],
  cpAmbComplete:  ["Complete", "Completar"],
  cpAmbDrop:      ["Drop {name}", "Abandonar {name}"],
  cpAmbDropped:   ["Dropped {name}", "Abandonada {name}"],
  cpAmbRewardTo:  ["Reward for {name}", "Recompensa de {name}"],
  cpAmbGiveTo:    ["Give the reward to {name}", "Dar la recompensa a {name}"],
  cpAmbGoal:      ["goal {n}", "meta {n}"],
  cpAmbUndo:      ["Undo {name}", "Deshacer {name}"],
  cpAmbDone:      ["Completed ambitions", "Ambiciones completadas"],
  cpBazaarHead:   ["Bazaar", "Bazar"],
  cpTabBuy:       ["Buy gear", "Comprar equipo"],
  cpTabRecruit:   ["Recruit", "Reclutar"],
  cpTabSell:      ["Sell", "Vender"],
  cpTabServices:  ["Services", "Servicios"],
  cpBazaarLabel:  ["Bazaar", "Bazar"],
  cpBuyFor:       ["Buy for", "Comprar para"],
  cpBuyBtn:       ["Choose gear to buy", "Elegir equipo para comprar"],
  cpBuyTitle:     ["Buy gear for {name}", "Comprar equipo para {name}"],
  cpBuyConfirm:   ["Buy {name}", "Comprar {name}"],
  cpBought:       ["Bought {name}", "Comprado {name}"],
  cpRecruitBtn:   ["Choose a minion to recruit", "Elegir un secuaz para reclutar"],
  cpRecruitTitle: ["Recruit a minion", "Reclutar un secuaz"],
  cpRecruitConfirm:["Recruit {name}", "Reclutar {name}"],
  cpSellNote:     ["Selling gear for half its price and the gear stash are app conventions, not rulebook rules. Treasures sell for 10 (minor) or 50 (greater) obols.",
                   "Vender equipo por la mitad de su precio y el almacén de equipo son convenciones de la app, no reglas del libro. Los tesoros se venden por 10 (menores) o 50 (mayores) óbolos."],
  cpNothingSell:  ["Nothing to sell.", "Nada que vender."],
  cpTreasureWord: ["Treasure", "Tesoro"],
  cpSoulRemove:   ["Remove for {n} obols", "Quitar por {n} óbolos"],
  cpTombRoll:     ["Roll a minor treasure", "Tirar un tesoro menor"],
  cpTombPay:      ["Pay {n} obols and take it", "Pagar {n} óbolos y quedártelo"],
  cpTombTitle:    ["Tomb Robber: give {name} to", "Ladrón de Tumbas: dar {name} a"],
  cpAlchBtn:      ["Buy a pot or potion", "Comprar una olla o poción"],
  cpAlchTitle:    ["Alchemy Workshop", "Taller de Alquimia"],
  cpUpgradesHead: ["Lair upgrades", "Mejoras de la Guarida"],
  cpOwnedN:       ["{n} owned", "{n} compradas"],
  cpBuyUp:        ["Buy for {n} obols", "Comprar por {n} óbolos"],
  cpRefund:       ["Refund {name}", "Reembolsar {name}"],
  cpRefunded:     ["Refunded {name}", "Reembolsado {name}"],
  cpImprHead:     ["Model improvements", "Mejoras de miniaturas"],
  cpImprChanges:  ["1 change|{n} changes", "1 cambio|{n} cambios"],
  cpColStat:      ["Stat", "Atributo"],
  cpColBase:      ["Base", "Base"],
  cpColChanges:   ["Changes", "Cambios"],
  cpColTotal:     ["Total", "Total"],
  cpAddChange:    ["Add a change", "Añadir un cambio"],
  cpChangeTitle:  ["Add a change to a model", "Añadir un cambio a una miniatura"],
  cpChangeModel:  ["Model", "Miniatura"],
  cpChooseModel:  ["Choose a model", "Elegir una miniatura"],
  cpChangeStat:   ["Stat", "Atributo"],
  cpChangeAmount: ["Amount", "Cantidad"],
  cpChangeWhy:    ["Reason", "Motivo"],
  cpChangeWhyPh:  ["For example: a house rule", "Por ejemplo: una regla de la casa"],
  cpChangeDel:    ["Remove change {name}", "Quitar cambio {name}"],
  cpNoChanges:    ["No changes yet for: {names}.", "Aún sin cambios en: {names}."],
  cpLogHead:      ["Battle log", "Registro de batallas"],
  cpLogBtn:       ["Log a battle", "Registrar una batalla"],
  cpLogTitle:     ["Log a battle", "Registrar una batalla"],
  cpLogSave:      ["Log battle", "Registrar batalla"],
  cpLogDel:       ["Remove battle {n}", "Quitar batalla {n}"],
  cpLogDeleted:   ["Removed battle {n}", "Batalla {n} quitada"],
  cpBattleN:      ["Battle {n}", "Batalla {n}"],
  cpObolsGained:  ["{n} obols gained", "{n} óbolos ganados"],
  cpNoBattles:    ["No battles logged yet.", "Aún no hay batallas registradas."],
  cpScnHead:      ["Next scenario", "Próximo escenario"],
  cpScnHint:      ["Roll or choose the environment and the mission. A dread omen only counts when both players agree to one.", "Tira o elige el entorno y la misión. Un augurio siniestro solo cuenta si ambos jugadores están de acuerdo."],
  cpRoll:         ["Roll", "Tirar"],
  cpRollFor:      ["Roll {what}", "Tirar {what}"],
  cpChoose:       ["Choose", "Elegir"],
  cpChooseFor:    ["Choose {what}", "Elegir {what}"],
  cpClearFor:     ["Clear {what}", "Borrar {what}"],
  cpHistHead:     ["History", "Historial"],
  cpMaladiesH:    ["Maladies", "Dolencias"],
  cpInactiveH:    ["Progress on ambitions that are not active", "Progreso en ambiciones no activas"],
  cpMakeActive:   ["Make {name} active", "Activar {name}"],
  cpNoMaladies:   ["No maladies.", "Sin dolencias."],
  cpDeployPayTitle:["Pay to deploy sellswords?", "¿Pagar el despliegue de secuaces a sueldo?"],
  cpDeployPayNote:["{names} are deployed. The rulebook asks for a deploy cost each battle.", "{names} están desplegados. El libro pide un coste de despliegue en cada batalla."],
  cpDeployPay:    ["Pay {n} obols", "Pagar {n} óbolos"],
  cpDeployNoPay:  ["Do not pay", "No pagar"],
  cpTreasuryAfter:["Treasury {from} to {to} obols", "Tesorería de {from} a {to} óbolos"],
  cpDeployWaived: ["The opponent's limit is 100 or more higher, so {names} deploy free.", "El límite del rival es 100 o más superior, así que {names} se despliegan gratis."],
  cpDeployDue:    ["{names} will cost {n} obols to deploy.", "Desplegar a {names} costará {n} óbolos."],
  cpFormCancel:   ["Cancel", "Cancelar"],
  cpFieldDate:    ["Date", "Fecha"],
  cpFieldObols:   ["Obols gained", "Óbolos ganados"],
  cpFieldNotes:   ["Notes", "Notas"],
  cpCleared:      ["not chosen", "sin elegir"],
});

export const iname = (k) => itemName(cat(), k, lang());
export const modelTitle = (m) => (m.name ? `${m.name} (${iname(m.profile)})` : iname(m.profile));
export const rowOf = (k) => cat().row(k) || {};
export const catRows = (c) => (cat().bundle.categories[c]?.rows || []).map(r => [`${c}/${slug(r.name)}`, r]);
export const fieldOf = (k, f) => { const v = String(pickField(rowOf(k), f, lang()) ?? "").trim(); return v === "—" || v === "-" ? "" : v; };
export const rules = (k) => ruleLines(rowOf(k), lang(), (x) => t(x)).join(" ");
export const obolsText = (n) => (n ? t("obolsN", { n }) : t("free"));
export const isSellsword = (m) => String(m.profile).startsWith("sellswords/");
export const isLeader = (m) => String(m.profile).startsWith("leaders/");
export const catTitle = (c) => pickField(cat().bundle.categories[c] || {}, "title", lang()) || cat().bundle.categories[c]?.title || c;

/** A change to the gathering with the campaign fields filled in. */
export const cc = (fn, opts) => commit((g) => { ensureCampaign(g, cat()); return fn(g); }, opts);
export const undoToast = (text) => toast(text, { action: t("undo"), onAction: undo });

/* ---- screen state (this device, this session) ------------------------------ */

export const CP = {
  shut: new Set(["history", "improvements", "upgrades"]),   // folded sections
  tab: "buy",                                   // Bazaar tab
  buyFor: null,                                 // model the next purchase is for
  picks: {},                                    // ambition reward targets
  form: null,                                   // the open form dialog: { kind, v }
};

/* ---- a section: heading on a rule, folds ---------------------------------- */

export function section(id, title, count, body) {
  const open = !CP.shut.has(id);
  return `<section class="sec cp-sec" id="cp-${id}"><header>` +
    `<h2><button type="button" class="cp-fold" data-act="cp-fold" data-id="${id}" data-fk="cp-fold:${id}" aria-expanded="${open}" aria-controls="cp-${id}-b" ` +
    `aria-label="${esc(t(open ? "cpFoldShut" : "cpFoldOpen", { name: title }))}">${icon(open ? "chevron-down" : "chevron-right")}<span>${esc(title)}</span></button></h2>` +
    `${count ? `<span class="cnt">${esc(count)}</span>` : ""}</header>` +
    `<div class="cp-body" id="cp-${id}-b"${open ? "" : " hidden"}>${body}</div></section>`;
}

/* ---- what a change would do (for pickers) ---------------------------------- */

export function previewOf(g, uid, apply) {
  const ev0 = evaluate(g, cat());
  const tr = trial(g, apply, uid);
  if (tr.error) return { reason: failText(tr.error), total: ev0.total, totalWas: ev0.total, delta: 0 };
  const was = ev0.models.find(x => x.uid === uid);
  const now = tr.ev.models.find(x => x.uid === uid) || (uid ? null : tr.ev.models.find(x => !ev0.models.some(y => y.uid === x.uid)));
  const t0 = Number(g.treasury) || 0, t1 = Number(tr.g.treasury) || 0;
  return {
    delta: tr.delta, total: tr.total, totalWas: ev0.total, reason: tr.reason,
    fresh: tr.fresh.map(w => describe(w, cat(), lang())), fixed: tr.fixed.map(w => describe(w, cat(), lang())),
    statsNow: now?.stats, statsWas: was?.stats,
    note: t0 !== t1 ? t("cpTreasuryAfter", { from: t0, to: t1 }) : "",
  };
}

/* ---- who gets a treasure ----------------------------------------------------- */

/** Pick where a treasure goes: the stash or a model. */
export function pickRecipient({ title, from = undefined, key, confirm = "cpGiveConfirm", apply, opener }) {
  const g = working();
  const rows = [];
  if (from !== null) rows.push({ value: "stash", name: t("stash"), costText: "", meta: "" });
  for (const m of g.models) if (m.uid !== from) rows.push({ value: m.uid, name: modelTitle(m), costText: "", meta: iname(m.profile) });
  openPicker({
    title, rows,
    preview: (v) => previewOf(working(), v === "stash" ? null : v, (copy) => apply(copy, v === "stash" ? null : v)),
    confirmLabel: (r) => t(confirm, { name: r.name }),
    onConfirm: (v) => cc((copy) => apply(copy, v === "stash" ? null : v)),
  }, opener);
}

/* ---- the treasure that waits to be taken ------------------------------------- */

const kindWord = (k) => t(k === "greater" ? "greaterT" : "minorT");

/** Roll buttons and a choice; `wizard` marks the after-battle copy. */
export function pendingBlock(g) {
  const p = getPendingTreasure(g);
  const owed = greaterOwed(g);
  if (!p) {
    return owed > 0 ? `<div class="cp-call"><p>${esc(tn("cpOwedPl", owed))}</p>` +
      `<div class="row">${btn("cp-claim", t("treasureToTake"), { kind: "line", ic: "gem" })}</div></div>` : "";
  }
  const choices = (p.choices || []).map((k, n) => `<li><div class="cp-row-main"><b>${esc(iname(k))}</b>` +
    `<span class="muted">${esc(rules(k))}</span></div>` +
    `<div class="cp-row-act">${btn("cp-take", t("cpTake", { name: iname(k) }), { kind: "line", args: { key: k, n } })}</div></li>`).join("");
  return `<div class="cp-call" role="group" aria-label="${esc(t("cpPendingHead", { kind: kindWord(p.kind) }))}">` +
    `<h3>${esc(t("cpPendingHead", { kind: kindWord(p.kind) }))}</h3>` +
    `<div class="row">${btn("cp-roll", t(choices ? "cpReroll" : (p.kind === "greater" ? "cpRollGreater" : "cpRollMinor")), { kind: "line", ic: "dices", args: { kind: p.kind } })}` +
    btn("cp-table", t("cpFromTable"), { kind: "line", args: { kind: p.kind } }) +
    btn("cp-cancel", t("cancel"), { kind: "quiet" }) + `</div>` +
    (choices ? `<ul class="cp-rows">${choices}</ul>` : "") + `</div>`;
}

const SRC_DONE = (g) => { const a = g.campaign?.afterBattle; return !!a; };
export const pendingActions = {
  "cp-claim": () => cc((g) => { setPendingTreasure(g, { kind: "greater", greater: true }); }),
  "cp-roll": (d) => cc((g) => {
    const keep = getPendingTreasure(g) || {};
    setPendingTreasure(g, { ...keep, kind: d.kind, choices: rollTreasure(cat(), d.kind) });
  }),
  "cp-cancel": () => cc((g) => { setPendingTreasure(g, null); }),
  "cp-table": (d, el) => {
    const rows = treasureTable(cat(), d.kind).map((k, n) => ({
      value: k, name: `${["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][n] || n + 1}. ${iname(k)}`, costText: "",
      rules: rules(k), meta: fieldOf(k, "cost"),
    }));
    openPicker({
      title: t("cpTableTitle", { kind: kindWord(d.kind) }), rows, preview: null,
      confirmLabel: (r) => t("cpTake", { name: r.name.replace(/^[IVX]+\. /, "") }),
      onConfirm: (k) => cc((g) => { setPendingTreasure(g, { ...(getPendingTreasure(g) || {}), kind: d.kind, choices: [k] }); }),
    }, el);
  },
  "cp-take": (d, el) => {
    const key = d.key;
    pickRecipient({
      title: t("cpGiveTitle", { name: iname(key) }), key, opener: el,
      apply: (copy, to) => {
        const pending = getPendingTreasure(copy);
        giveTreasure(copy, key, to, { greaterClaim: !!pending?.greater, ambition: pending?.ambition || null });
        if (pending?.source === "rewards" && copy.campaign.afterBattle) copy.campaign.afterBattle.treasuresLeft = Math.max(0, copy.campaign.afterBattle.treasuresLeft - 1);
        setPendingTreasure(copy, null);
      },
    });
  },
};

/* ---- the sellsword deployment prompt ------------------------------------------ */

/** Resolves "pay", "skip" or null (cancelled). Resolves "skip" at once when nothing is due. */
export function askDeployment(g) {
  const { due, total } = deployCosts(g, cat());
  if (!total) return Promise.resolve("skip");
  const names = due.map(x => { const m = g.models.find(y => y.uid === x.uid); return m.name || iname(x.key); }).join(", ");
  return new Promise((resolve) => {
    let how = null;
    const d = openDialog({
      id: "dlg-deploy", title: t("cpDeployPayTitle"), cls: "small",
      body: `<p>${esc(t("cpDeployPayNote", { names }))}</p>`,
      foot: btn("dlg-close", t("cpFormCancel"), { kind: "line", args: { dlg: "dlg-deploy" } }) +
        btn("cp-nopay", t("cpDeployNoPay"), { kind: "line" }) + btn("cp-pay", t("cpDeployPay", { n: total }), { kind: "primary" }),
      onClose: () => resolve(how),
    });
    d.querySelector('[data-act="cp-pay"]').addEventListener("click", () => { how = "pay"; d.close("ok"); });
    d.querySelector('[data-act="cp-nopay"]').addEventListener("click", () => { how = "skip"; d.close("ok"); });
  });
}

/** "Sword X will cost N to deploy" / "deploy free" line above Log / Finish. */
export function deployNote(g) {
  const { waived, models, due, total } = deployCosts(g, cat());
  const names = (list) => list.map(x => modelTitle(g.models.find(m => m.uid === x.uid))).join(", ");
  if (waived && models.length) return `<p class="muted">${esc(t("cpDeployWaived", { names: names(models) }))}</p>`;
  if (!due.length) return "";
  return `<p class="muted">${esc(t("cpDeployDue", { names: names(due), n: total }))}</p>`;
}

/* ---- a small form dialog ----------------------------------------------------- */

/**
 * A form in a dialog with its own state (CP.form = { id, v, draw(v), ok(v) → bool|string, okLabel, valid(v) }).
 * Controls inside use the actions `cpf-set` (value into v[key]), `cpf-step`, `cpf-pick`, inputs `cpf-text`.
 */
export function openForm(spec, opener) {
  CP.form = { ...spec, v: { ...spec.v } };
  const d = openDialog({
    id: "dlg-cpf", title: spec.title, cls: "sheetlike", opener,
    body: `<div class="stack" id="cpf-body">${spec.draw(CP.form.v)}</div>`,
    foot: btn("dlg-close", t("cpFormCancel"), { kind: "line", args: { dlg: "dlg-cpf" } }) +
      btn("cpf-ok", spec.okLabel, { kind: "primary", disabled: !spec.valid(CP.form.v) }),
    onClose: () => { CP.form = null; },
  });
  return d;
}
export function redrawForm() {
  const f = CP.form, d = document.getElementById("dlg-cpf");
  if (!f || !d) return;
  const fk = document.activeElement?.dataset?.fk;
  d.querySelector("#cpf-body").innerHTML = f.draw(f.v);
  const ok = d.querySelector('[data-act="cpf-ok"]');
  if (ok) ok.disabled = !f.valid(f.v);
  if (fk) d.querySelector(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true });
}
export const formActions = {
  "cpf-set": (d) => { CP.form.v[d.key] = d.value; redrawForm(); },
  "cpf-step": (d) => { const v = CP.form.v; v[d.key] = Math.max(Number(d.min ?? -99), Math.min(Number(d.max ?? 99), (Number(v[d.key]) || 0) + Number(d.by))); redrawForm(); },
  "cpf-pick": (d, el) => CP.form.pick(d.key, el, (val) => { CP.form.v[d.key] = val; redrawForm(); }),
  "cpf-ok": () => {
    const f = CP.form;
    if (!f || !f.valid(f.v)) return;
    Promise.resolve(f.ok(f.v)).then((done) => { if (done !== false) closeDialog("dlg-cpf", "ok"); });
  },
};
export const formInputs = {
  "cpf-text": (v, d) => { if (CP.form) { CP.form.v[d.key] = v; const ok = document.querySelector('#dlg-cpf [data-act="cpf-ok"]'); if (ok) ok.disabled = !CP.form.valid(CP.form.v); } },
};
