/**
 * Play: the table tally. Turn, mana dice, and per model HP, AP and Activated.
 * State lives beside the gathering (web/js/builder-play.js: LS.play per
 * gathering id), never in the gathering, a draft, a link or the treasury, so
 * nothing here goes through commit(). Play keeps its own Undo history.
 *
 * Undo wiring (see the hand-back): actions.undo replaces A.undo while Play is
 * showing and falls back to the gathering's undo elsewhere; Ctrl/Cmd+Z is
 * caught here (capture phase) on the Play route; after() enables the header
 * Undo button when Play has something to undo.
 */
import { pickField } from "../../../web/js/i18n.js";
import { keyword, label, itemName } from "../../../web/js/builder/messages.js";
import { openKey, ruleLines } from "../../../web/js/builder/rulehelp.js";
import * as P from "../../../web/js/builder/play.js";
import { loadPlay, playAction, slotsOf, keepAwake, canUndoPlay, undoPlay, RABBLE } from "../../../web/js/builder-play.js";
import { esc, icon, btn, ctl, ib, check, stepper, note, stats, STATS, statLabel, statValue, confirmBox, toast } from "../ui.js";
import { t, tn, addWords, lang } from "../words.js";
import { S, cat, render as rerender, working, ctx, undo as undoGathering } from "../app.js";
import { gatheringHead, lines } from "./build.js";
import { plain } from "./campaign-common.js";

addWords({
  plTurn:        ["Turn {n}", "Turno {n}"],
  plFigures:     ["{n} of {total} figures activated", "{n} de {total} figuras activadas"],
  plFiguresShort:["{n} of {total} figures", "{n} de {total} figuras"],
  plManaLeft:    ["Mana dice", "Dados de maná"],
  plResetAsk:    ["Start a new game? The turn goes back to 1, all models return to full HP and AP, and the mana dice reset. Your gathering is not changed.",
                  "¿Empezar una partida nueva? El turno vuelve a 1, todas las miniaturas recuperan HP y PA y los dados de maná se reinician. Tu Séquito no cambia."],
  plResetTitle:  ["Reset game", "Reiniciar partida"],
  plFigureOf:    ["Figure {n} of {m}", "Figura {n} de {m}"],
  plReserveHead: ["In reserve ({n})", "En reserva ({n})"],
  plReserveNote: ["Models in reserve are not deployed and are not counted as activated.", "Las miniaturas en reserva no se despliegan ni cuentan como activadas."],
  plRabble:      ["The Desperate Rabble is deployed as 3 figures, each with its own HP and activation.", "La Chusma Desesperada se despliega como 3 figuras, cada una con sus propios HP y activación."],
  plRules:       ["Rules", "Reglas"],
  plHideRule:    ["Hide rule: {name}", "Ocultar regla: {name}"],
  plShowRule:    ["Show rule: {name}", "Mostrar regla: {name}"],
  plSameRules:   ["Same rules as figure 1.", "Mismas reglas que la figura 1."],
  plManaLoose:   ["Some of the leader's mana is not split by keyword yet. Assign it in Build.", "Parte del maná del líder aún no está repartido por palabra clave. Asígnalo en Construir."],
  plUndone:      ["Undone.", "Deshecho."],
  plNextDone:    ["Turn {n} started. Every model has its AP back.", "Turno {n}. Cada miniatura recupera sus PA."],
  plHp:          ["HP", "HP"],   // the Spanish book keeps HP
  plAp:          ["AP", "PA"],
  plHpOf:        ["of {n}", "de {n}"],
  plNone:        ["No models yet. Add your leader in Build.", "Aún no hay miniaturas. Añade tu líder en Construir."],
});

const L = (k) => label(k, lang());
const iname = (k) => itemName(cat(), k, lang());
const modelName = (m) => m.name || iname(m.profile);
const onPlay = () => S.route === "gatherings/play";

/* ---- small state --------------------------------------------------------- */
const openRules = new Set();       // rule chips open (memory only)
let reserveOpen = false;

const isReserve = (m) => P.isReserve(m);
const leaderMana = (g) => g.models.find(m => m.mana && Object.values(m.mana).some(Number))?.mana || {};

/** What the screen needs, derived once per render. */
function model(c) {
  const { g, ev } = c;
  const s = loadPlay(g);
  const table = g.models.map((m, i) => ({ m, i })).filter(x => !isReserve(x.m));
  const reserve = g.models.map((m, i) => ({ m, i })).filter(x => isReserve(x.m));
  const uids = table.flatMap(x => slotsOf(x.m));
  const lm = leaderMana(g);
  return { s, table, reserve, uids, lm, done: P.activatedCount(s, uids) };
}

/* ---- header status ------------------------------------------------------- */
export function head(c) {
  const { g } = c;
  if (!g) return "";
  const { s, uids, lm, done } = model(c);
  const dice = P.MANA_TYPES.filter(k => (lm[k] || 0) || (s.mana?.[k] || 0));
  return `<div class="tot"><b class="num">${esc(t("plTurn", { n: s.turn }))}</b><small>${esc(t("plFiguresShort", { n: done, total: uids.length }))}</small></div>` +
    (dice.length
      ? `<div class="tot"><b class="num">${dice.map(k => `${esc(L(k))} ${P.manaLeft(s, k, lm[k] || 0)}`).join(" · ")}</b><small>${esc(t("plManaLeft"))}</small></div>`
      : `<div class="tot"><b class="num">0</b><small>${esc(t("plManaLeft"))}</small></div>`);
}

/* ---- rule chips ---------------------------------------------------------- */
function chipsOf(m) {
  const shown = new Set(weaponKeys(m));   // shown inline with their profile: not again as a disclosure row
  const groups = [
    ["weapons", m.weapons || []], ["spells", m.spells || []], ["armour", m.armour || []],
    ["equipment", [...(m.equipment || []), ...(m.treasures || [])]], ["traits", m.traits || []],
  ];
  const out = [];
  for (const [list, keys] of groups) for (const k of keys) if (!shown.has(k)) out.push({ rk: openKey(m.uid, list, k), name: iname(k), lines: lines(k).map(plain) });
  const own = String(pickField(cat().row(m.profile) || {}, "special_rules", lang()) || "").trim();
  const ownLines = own && own !== "—" && own !== "-" ? own.split(/\n+/).filter(Boolean).map(plain) : [];
  if (ownLines.length) out.push({ rk: openKey(m.uid, "play-own", m.profile), name: t("plRules"), lines: ownLines });
  return out;
}

function rulesBlock(m) {
  const chips = chipsOf(m);
  if (!chips.length) return "";
  return `<ul class="pl-rules" aria-label="${esc(t("plRules"))}">` + chips.map(c => {
    if (!c.lines.length) return `<li><span class="pl-rn plain">${esc(c.name)}</span></li>`;
    const on = openRules.has(c.rk);
    return `<li>${ctl("pl-rule", `<span>${esc(c.name)}</span>${icon(on ? "chevron-up" : "chevron-down")}`, { cls: "pl-rn", args: { rk: c.rk },
      attrs: `aria-expanded="${on}" aria-label="${esc(t(on ? "plHideRule" : "plShowRule", { name: c.name }))}"` })}` +
      (on ? `<div class="pl-rule">${c.lines.map(x => `<p>${esc(x)}</p>`).join("")}</div>` : "") + `</li>`;
  }).join("") + `</ul>`;
}

/** Weapon profile lines ("Range 6 ″ · Attacks 1 · Damage 2") shown inline, one per weapon. */
const profiled = (k) => { const row = cat().row(k); return !!row && row.damage != null && (row.range != null || row.attacks != null); };
const weaponKeys = (m) => [...(m.weapons || []), ...(m.equipment || []), ...(m.treasures || [])].filter(profiled);
function weaponLines(m) {
  return weaponKeys(m).map(k => {
    const row = cat().row(k);
    const [first = "", ...rest] = ruleLines(row, lang(), L);
    const nums = first.replace(new RegExp(`(${L("range")}) (\\d+)(?!″)`), "$1 $2″");
    const line = [nums, ...rest.map(plain)].filter(Boolean).join(" · ");
    return nums ? `<li><b>${esc(iname(k))}</b><span>${esc(line.replace(/\s*—\s*/g, ": "))}</span></li>` : "";
  }).filter(Boolean);
}

/* ---- one figure ---------------------------------------------------------- */
function card(c, { m, i }, s, slot, many) {
  const e = c.ev.models[i];
  const st = e.stats || {};
  const hpMax = st.hp || 0, apMax = st.ap || 0;
  const id = slotsOf(m)[slot];
  const mk = P.mark(s, id);
  const dead = P.isShattered(s, id, hpMax);
  const kws = [...(e.keywords || []).map(k => keyword(k, lang())), e.affinity ? L(e.affinity) : ""].filter(Boolean).filter((v, j, a) => a.indexOf(v) === j);
  const nm = modelName(m);
  const who = many ? `${nm} (${t("plFigureOf", { n: slot + 1, m: many })})` : nm;
  const hpLeft = P.hpLeft(s, id, hpMax), apLeft = P.apLeft(s, id, apMax);
  return `<li class="pl-card${mk.act ? " done" : ""}${dead ? " dead" : ""}${isReserve(m) ? " reserve" : ""}" id="pl-${esc(id)}">
    <div class="pl-top"><div class="pl-id"><h3>${esc(nm)}</h3>${dead ? `<span class="pl-tag">${icon("triangle-alert")}${esc(L("playShattered"))}</span>` : ""}
      <p class="pl-sub">${esc([many ? t("plFigureOf", { n: slot + 1, m: many }) : "", ...kws].filter(Boolean).join(" · "))}</p></div>
      ${check("pl-act", L("playActivated"), !!mk.act, { args: { uid: id } })}</div>
    ${stats(st, { cls: "pl-stats", only: ["move", "violence", "ranged"] })}   <!-- HP and AP live in the steppers -->
    <div class="pl-ctl">
      <div class="pl-one"><span class="pl-l">${esc(t("plHp"))}<small>${esc(t("plHpOf", { n: hpMax }))}</small></span>
        ${stepper("pl-hp", hpLeft, { label: `${t("plHp")}: ${who}`, min: 0, max: hpMax, args: { uid: id } })}</div>
      <div class="pl-one"><span class="pl-l">${esc(t("plAp"))}<small>${esc(t("plHpOf", { n: apMax }))}</small></span>
        ${stepper("pl-ap", apLeft, { label: `${t("plAp")}: ${who}`, min: 0, max: apMax, args: { uid: id } })}</div>
    </div>
    ${slot === 0 && weaponLines(m).length ? `<ul class="pl-wpn" aria-label="${esc(L("weapons"))}">${weaponLines(m).join("")}</ul>` : ""}
    ${slot === 0 ? rulesBlock(m) : `<p class="pl-sub">${esc(t("plSameRules"))}</p>`}
  </li>`;
}

function cardsOf(c, rows, s) {
  return rows.flatMap(x => {
    const slots = slotsOf(x.m);
    return slots.map((_, n) => card(c, x, s, n, slots.length > 1 ? slots.length : 0));
  }).join("");
}

/* ---- the screen ---------------------------------------------------------- */
export function render(c) {
  const { g } = c;
  const head_ = gatheringHead(c);
  if (!g.models.length) return head_ + `<p class="muted">${esc(t("plNone"))}</p>`;
  const { s, table, reserve, uids, lm, done } = model(c);
  const hasRabble = g.models.some(m => m.profile === RABBLE && !isReserve(m));
  const mana = P.MANA_TYPES.filter(k => (lm[k] || 0) || (s.mana?.[k] || 0));
  const leaderI = g.models.findIndex(m => m.mana && Object.values(m.mana).some(Number));
  const loose = leaderI >= 0 ? P.unassignedMana(c.ev.models[leaderI]?.mana, Object.values(lm).reduce((n, v) => n + (Number(v) || 0), 0)) : 0;
  return head_ + `<section class="pl measure" aria-label="${esc(t("play"))}">
    <div class="pl-bar">
      <p class="pl-count num" role="status">${esc(t("plTurn", { n: s.turn }))}: ${esc(t("plFigures", { n: done, total: uids.length }))}</p>
      <div class="pl-bar-act">${btn("pl-next", L("playNext"), { kind: "primary", ic: "chevron-right" })}${btn("pl-reset", t("plResetTitle"), { kind: "quiet", disabled: P.isFresh(s) })}</div>
    </div>
    ${mana.length ? `<div class="pl-mana" role="group" aria-label="${esc(L("playMana"))}"><h2>${esc(L("playMana"))}</h2>` +
      mana.map(k => `<div class="pl-one"><span class="pl-l">${esc(L(k))}</span>${stepper("pl-mana", P.manaLeft(s, k, lm[k] || 0), { label: `${L("playMana")}: ${L(k)}`, min: 0, max: 99, args: { type: k } })}</div>`).join("") +
      (loose ? note(t("plManaLoose")) : "") + `</div>` : ""}
    ${hasRabble ? `<p class="pl-sub">${esc(t("plRabble"))}</p>` : ""}
    <ul class="pl-list">${cardsOf(c, table, s)}</ul>
    ${reserve.length ? `<div class="pl-res">${ctl("pl-reserve", `${icon(reserveOpen ? "chevron-up" : "chevron-down")}<span>${esc(t("plReserveHead", { n: reserve.length }))}</span>`, { cls: "pl-fold fr", attrs: `aria-expanded="${reserveOpen}"` })}` +
      (reserveOpen ? `<p class="pl-sub">${esc(t("plReserveNote"))}</p><ul class="pl-list">${cardsOf(c, reserve, s)}</ul>` : "") + `</div>` : ""}
  </section>`;
}

/** After each draw: Play's Undo lights the header button; the screen stays awake. */
export function after() {
  const b = document.querySelector('#hdr [data-act="undo"]');
  const g = working();
  if (b && g) { const can = canUndoPlay(g); b.disabled = !can; b.toggleAttribute("aria-disabled", !can); }
  keepAwake(true);
}

/* ---- wake lock follows the route ----------------------------------------- */
if (typeof document !== "undefined") {
  new MutationObserver(() => { if (document.body.dataset.view !== "play") keepAwake(false); })
    .observe(document.body, { attributes: true, attributeFilter: ["data-view"] });
  // Ctrl/Cmd+Z on Play undoes Play steps, not the gathering's.
  document.addEventListener("keydown", (e) => {
    if (!onPlay() || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== "z" || e.target.closest?.("input, textarea")) return;
    e.preventDefault(); e.stopImmediatePropagation();
    undoPlayStep();
  }, true);
}

function undoPlayStep() {
  const g = working();
  if (!g) return;
  if (!undoPlay(g)) { toast(t("noUndo")); return; }
  toast(t("plUndone"));
  rerender();
}

/* ---- actions ------------------------------------------------------------- */
const run = (act, uid, value) => { const g = working(); if (g) { playAction(g, ctx().ev, act, uid, value); rerender(); } };

export const actions = {
  undo: () => { if (onPlay()) undoPlayStep(); else undoGathering(); },
  "pl-hp": (d) => run(Number(d.by) < 0 ? "pl-hp-" : "pl-hp+", d.uid),
  "pl-ap": (d) => run(Number(d.by) < 0 ? "pl-ap-" : "pl-ap+", d.uid),
  "pl-mana": (d) => run(Number(d.by) < 0 ? "pl-mana-" : "pl-mana+", d.type),
  "pl-next": () => { run("pl-next"); toast(t("plNextDone", { n: loadPlay(working()).turn })); },
  "pl-reset": async () => {
    if (!(await confirmBox(t("plResetAsk"), { ok: t("plResetTitle"), danger: true, title: t("plResetTitle") }))) return;
    run("pl-reset");
    toast(t("plResetTitle"), { action: t("undo"), onAction: undoPlayStep });
  },
  "pl-rule": (d) => { if (openRules.has(d.rk)) openRules.delete(d.rk); else openRules.add(d.rk); rerender(); },
  "pl-reserve": () => { reserveOpen = !reserveOpen; rerender(); },
};
export const inputs = {
  "pl-act": (v, d) => run("pl-act", d.uid),
};
