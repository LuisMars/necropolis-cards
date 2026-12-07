/**
 * Campaign: the after-battle wizard (rulebook p.65) as a dialog. The sequence
 * lives in g.campaign.afterBattle (so it survives a reload); this module only
 * keeps the dice a player types and draws the dialog again after each change.
 */
import { pickField } from "../../../web/js/i18n.js";
import { evaluate, treasureKind } from "../../../web/js/builder/rules.js";
import {
  d, d10, startAfterBattle, maladyFor, applyMalady, applyVictoryRewards, setBattleResult, incomeUpgrades,
  applyLairIncome, applyPurloiner, finishAfterBattle, greaterOwed, rollTreasure, setPendingTreasure,
  getPendingTreasure, payDeployment,
} from "../../../web/js/builder/campaign.js";
import { savePlay } from "../../../web/js/builder-play.js";
import { afterBattle } from "../../../web/js/builder/play.js";
import { esc, icon, btn, seg, check, field, note, openDialog, confirmBox, toast } from "../ui.js";
import { t, tn, lang, addWords } from "../words.js";
import { cat, working, render } from "../app.js";
import { openPicker } from "./picker.js";
import { plain, iname, modelTitle, catRows, fieldOf, cc, pendingBlock, deployNote, askDeployment, isLeader } from "./campaign-common.js";
import { ambitionsBody } from "./campaign-ambitions.js";
import { scenarioRows } from "./campaign-bazaar.js";

addWords({
  wzTitle:       ["After the battle", "Después de la batalla"],
  wzStepOf:      ["Step {n} of 6: {name}", "Paso {n} de 6: {name}"],
  wzSteps:       ["Steps", "Pasos"],
  wzGoto:        ["Go to step {n}: {name}", "Ir al paso {n}: {name}"],
  wzTreasuryNow: ["Treasury {n} obols. {add} obols added so far.", "Tesorería {n} óbolos. {add} óbolos añadidos hasta ahora."],
  wzTreasuryNone:["Treasury {n} obols. No obols added yet.", "Tesorería {n} óbolos. Aún no se añadió ningún óbolo."],
  wzBegin:       ["Start with Maladies", "Empezar por las Dolencias"],
  wzBack:        ["Back", "Atrás"],
  wzNext:        ["Next: {name}", "Siguiente: {name}"],
  wzFinish:      ["Finish and log the battle", "Terminar y registrar la batalla"],
  wzDiscard:     ["Discard this sequence", "Descartar esta secuencia"],
  wzDiscardAsk:  ["Discard the after-battle sequence? What you already applied (obols, maladies, rewards) stays; only the unfinished steps and the log entry are dropped.",
                  "¿Descartar la secuencia? Lo que ya aplicaste (óbolos, dolencias, recompensas) se queda; solo se descartan los pasos sin terminar y la entrada del registro."],
  wzSkipAsk:     ["This step has not been applied yet. Go on without it?", "Este paso aún no se ha aplicado. ¿Seguir sin aplicarlo?"],
  wzSkipOk:      ["Go on without it", "Seguir sin aplicarlo"],
  wzRollApply:   ["Roll and apply", "Tirar y aplicar"],
  wzTypeDie:     ["Or type the die you rolled", "O escribe el dado que sacaste"],
  wzApplyTyped:  ["Apply typed dice", "Aplicar los dados escritos"],
  wzDieN:        ["Die {n} (1 to 10)", "Dado {n} (1 a 10)"],
  wzEnv:         ["Environment", "Entorno"],
  wzMission:     ["Mission", "Misión"],
  wzOmen:        ["Dread omen", "Augurio siniestro"],
  wzApplyMalady: ["Apply {name}", "Aplicar {name}"],
  wzRolled:      ["You rolled {n}: {name}", "Sacaste {n}: {name}"],
  wzPickStat:    ["Choose the stat", "Elige el atributo"],
  wzPickTreasure:["Choose the minor treasure", "Elige el tesoro menor"],
  wzApplied:     ["Applied", "Aplicado"],
  wzRewardLine:  ["{res}: {base} + two d10", "{res}: {base} + dos d10"],
  wzRewardDone:  ["+{n} obols ({base} + {dice})", "+{n} óbolos ({base} + {dice})"],
  wzRollsLeft:   ["1 minor treasure roll left|{n} minor treasure rolls left", "Queda 1 tirada de tesoro menor|Quedan {n} tiradas de tesoro menor"],
  wzRollsLost:   ["1 minor treasure roll is lost if you finish now|{n} minor treasure rolls are lost if you finish now", "Se pierde 1 tirada de tesoro menor si terminas ahora|Se pierden {n} tiradas de tesoro menor si terminas ahora"],
  wzIncomeH:     ["Lair income", "Ingresos de la Guarida"],
  wzPurlH:       ["Purloiner", "Ladrón"],
  wzIncomeGot:   ["{name}: +{n} obols", "{name}: +{n} óbolos"],
  wzPurlMove:    ["Second die only if the first is at or under Move {n}", "Segundo dado solo si el primero es igual o menor que el Movimiento {n}"],
  wzRollApplyFor:["Roll and apply for {name}", "Tirar y aplicar para {name}"],
  wzHintMinor:   ["Add minor ambitions to pursue and tick progress made in the battle.", "Añade ambiciones menores y marca el progreso hecho en la batalla."],
  wzHintAmb:     ["Complete ambitions that reached their goal and take the rewards.", "Completa las ambiciones que alcanzaron su meta y toma las recompensas."],
  wzHintTotal:   ["Every fifth completed ambition earns a greater treasure.", "Cada quinta ambición completada da un tesoro mayor."],
  wzCompleted:   ["{n} ambitions completed in total", "{n} ambiciones completadas en total"],
  wzNoneOwed:    ["No greater treasure is owed.", "No se te debe ningún tesoro mayor."],
  wzResult:      ["Result", "Resultado"],
  wzChooseFor:   ["Choose {what}", "Elegir {what}"],
  wzRewardsGone: ["The rewards for the old result came back out. Apply them again.", "Las recompensas del resultado anterior se descontaron. Aplícalas otra vez."],
});

const W = { dice: {} };          // typed dice, by key
let opener = null;

/* ---- reading the state ------------------------------------------------------ */

const stepName = (n, steps) => (n === 0 ? t("battle") : pickField(steps[n - 1] || {}, "name", lang()));
const steps = () => cat().rules.after_battle || [];
const stepOf = (a) => Math.min(Math.max(0, Number(a.step) || 0), 5);
const isDie = (v) => /^\s*(10|[1-9])\s*$/.test(String(v ?? ""));
const dieField = (k, n) => field("wz-die", t("wzDieN", { n }), W.dice[k] ?? "", { args: { k }, type: "text", attrs: 'inputmode="numeric" maxlength="2"', cls: "cp-die" });
const typedBtn = (name, label, keys, args = {}) =>
  btn(name, label, { kind: "line", args, disabled: !keys.every(k => isDie(W.dice[k])), attrs: `data-need="${keys.join(" ")}"` });

function applied(g, a, step) {
  if (step === 1) return !a.battle.leaderShattered || !!a.done.maladies;
  if (step === 2) return !!a.done.rewards;
  return true;
}

/* ---- step bodies -------------------------------------------------------------- */

function pickBtn(act, label, value, args) {
  return `<button type="button" class="pickbtn fr" data-act="${act}" data-fk="${act}:${args.part}" data-part="${args.part}" aria-haspopup="dialog"><small>${esc(label)}</small><b>${esc(value || t("cpNone"))}</b></button>`;
}

function battleStep(g, a) {
  const b = a.battle;
  const res = ["win", "loss", "draw"].map(r => ({ value: r, label: t(r) }));
  return `<div class="stack">
    ${field("wz-date", t("cpFieldDate"), b.date || "", { type: "date" })}
    <div class="cp-three">
      ${pickBtn("wz-pick", t("wzEnv"), b.environment ? iname(b.environment) : "", { part: "environments" })}
      ${pickBtn("wz-pick", t("wzMission"), b.mission ? iname(b.mission) : "", { part: "missions" })}
      ${pickBtn("wz-pick", t("wzOmen"), b.omen ? iname(b.omen) : "", { part: "dread-omens" })}
    </div>
    <div class="fld"><span class="lbl">${esc(t("wzResult"))}</span>${seg("wz-result", res, b.result, { label: t("wzResult") })}</div>
    ${check("wz-shattered", t("leaderShattered"), !!b.leaderShattered)}
    ${field("wz-notes", t("cpFieldNotes"), b.notes || "")}
    ${deployNote(g)}</div>`;
}

const head = (key) => { const s = steps().find(x => x.key === key); return s ? `<h3 class="cp-sub">${esc(pickField(s, "name", lang()))}</h3>` : ""; };
const doneLine = (text) => `<p class="cp-done">${icon("check")}<span>${esc(text)}</span></p>`;

function maladiesStep(g, a) {
  const hp = `<p class="muted">${esc(t("fullHp"))}</p>`;
  if (!a.battle.leaderShattered) return `${head("maladies")}<p>${esc(t("notShattered"))}</p>${hp}`;
  const done = a.done.maladies;
  if (done) {
    const def = maladyFor(cat(), done.roll);
    return `${head("maladies")}${doneLine(`${t("wzApplied")}: ${done.roll}, ${pickField(def, "name", lang())}${done.stat ? ` (${t(done.stat)})` : ""}`)}` +
      `<p>${esc(plain(pickField(def, "effect", lang())))}</p>${hp}`;
  }
  const def = a.maladyRoll ? maladyFor(cat(), a.maladyRoll) : null;
  const leader = g.models.find(isLeader);
  let choice = "";
  if (def?.stat_by) {
    choice = `<div class="fld"><span class="lbl">${esc(t(def.stat_by === "opponent" ? "opponentPicks" : "youPick"))}</span>` +
      seg("wz-stat", ["move", "violence", "ranged"].map(s => ({ value: s, label: t(s) })), W.stat || "", { label: t("wzPickStat") }) + `</div>`;
  } else if (def?.lose_minor_treasure) {
    const minor = (leader?.treasures || []).map((k, n) => [n, k]).filter(([, k]) => treasureKind(cat(), k) === "minor");
    choice = minor.length ? `<div class="fld"><span class="lbl">${esc(t("opponentPicks"))}</span>` +
      seg("wz-tre", minor.map(([n, k]) => ({ value: String(n), label: iname(k) })), W.tre ?? "", { label: t("wzPickTreasure"), cls: "auto" }) + `</div>` : `<p>${esc(t("noMinorOnLeader"))}</p>`;
  }
  const rolled = def ? `<p><b>${esc(t("wzRolled", { n: a.maladyRoll, name: pickField(def, "name", lang()) }))}</b> <span class="muted">${esc(plain(pickField(def, "effect", lang())))}</span></p>` : "";
  const needStat = def?.stat_by && !W.stat;
  return `${head("maladies")}${rolled}${choice}` +
    (def ? `<div class="row">${btn("wz-mal-apply", t("wzApplyMalady", { name: pickField(def, "name", lang()) }), { kind: "primary", disabled: !!needStat })}</div>`
         : `<div class="row">${btn("wz-mal-roll", t("wzRollApply"), { kind: "primary", ic: "dices" })}</div>` +
           `<div class="cp-typed"><span class="muted">${esc(t("wzTypeDie"))}</span>${dieField("mal", 1)}${typedBtn("wz-mal-typed", t("wzApplyTyped"), ["mal"])}</div>`) + hp;
}

function rewardsStep(g, a) {
  const r = cat().rules.victory_rewards?.[a.battle.result === "loss" ? "loss" : "win"] || {};
  const done = a.done.rewards;
  const main = done
    ? doneLine(t("wzRewardDone", { n: done.obols, base: r.obols ?? done.obols - done.dice.reduce((s, x) => s + x, 0), dice: done.dice.join(" + ") }))
    : `<p>${esc(t("wzRewardLine", { res: t(a.battle.result === "loss" ? "loss" : "win"), base: r.obols }))}</p>` +
      `<div class="row">${btn("wz-rew-roll", t("wzRollApply"), { kind: "primary", ic: "dices" })}</div>` +
      `<div class="cp-typed"><span class="muted">${esc(t("wzTypeDie"))}</span>${dieField("d1", 1)}${dieField("d2", 2)}${typedBtn("wz-rew-typed", t("wzApplyTyped"), ["d1", "d2"])}</div>`;
  const left = a.treasuresLeft;
  const pend = getPendingTreasure(g);
  const treasures = done && left > 0 && !pend
    ? `<div class="row"><span>${esc(tn("wzRollsLeft", left))}</span>${btn("wz-tre-roll", t("cpRollMinor"), { kind: "line", ic: "dices" })}</div>` : "";
  const income = incomeUpgrades(g, cat()).map(k => {
    const got = a.done.income?.[k];
    return got != null ? `<li>${doneLine(t("wzIncomeGot", { name: iname(k), n: got }))}</li>`
      : `<li><b>${esc(iname(k))}</b><div class="cp-typed">${btn("wz-inc-roll", t("wzRollApply"), { kind: "line", ic: "dices", args: { key: k }, attrs: `aria-label="${esc(t("wzRollApplyFor", { name: iname(k) }))}"` })}` +
        `${dieField(`inc-${k}`, 1)}${typedBtn("wz-inc-typed", t("wzApplyTyped"), [`inc-${k}`], { key: k })}</div></li>`;
  }).join("");
  const evs = evaluate(g, cat());
  const purl = g.models.filter(m => (m.traits || []).includes("wretched-undead-traits/purloiner")).map(m => {
    const got = a.done.purloiner?.[m.uid];
    const mv = evs.models.find(x => x.uid === m.uid)?.stats.move ?? 0;
    return got != null ? `<li>${doneLine(t("wzIncomeGot", { name: modelTitle(m), n: got }))}</li>`
      : `<li><b>${esc(modelTitle(m))}</b><p class="muted">${esc(t("wzPurlMove", { n: mv }))}</p><div class="cp-typed">` +
        `${btn("wz-purl-roll", t("wzRollApply"), { kind: "line", ic: "dices", args: { uid: m.uid }, attrs: `aria-label="${esc(t("wzRollApplyFor", { name: modelTitle(m) }))}"` })}` +
        `${dieField(`p1-${m.uid}`, 1)}${dieField(`p2-${m.uid}`, 2)}${typedBtn("wz-purl-typed", t("wzApplyTyped"), [`p1-${m.uid}`, `p2-${m.uid}`], { uid: m.uid })}</div></li>`;
  }).join("");
  return `${head("rewards")}${main}${treasures}${pendingBlock(g)}` +
    (income ? `<h3 class="cp-sub">${esc(t("wzIncomeH"))}</h3><ul class="cp-rows stack-rows">${income}</ul>` : "") +
    (purl ? `<h3 class="cp-sub">${esc(t("wzPurlH"))}</h3><ul class="cp-rows stack-rows">${purl}</ul>` : "");
}

const minorStep = (g) => `${head("minor")}<p class="muted">${esc(t("wzHintMinor"))}</p>${ambitionsBody(g)}`;
const ambStep = (g) => `${head("ambitions")}<p class="muted">${esc(t("wzHintAmb"))}</p>${pendingBlock(g)}${ambitionsBody(g)}`;
function totalStep(g, a) {
  const owed = greaterOwed(g);
  const lost = a.treasuresLeft;
  return `${head("total")}<p class="muted">${esc(t("wzHintTotal"))}</p><p>${esc(t("wzCompleted", { n: g.ambitions.completed }))}</p>` +
    (owed > 0 ? "" : `<p class="muted">${esc(t("wzNoneOwed"))}</p>`) + pendingBlock(g) +
    (lost > 0 ? note(tn("wzRollsLost", lost), "prob") : "") + deployNote(g);
}
const BODIES = [battleStep, maladiesStep, rewardsStep, minorStep, ambStep, totalStep];

/* ---- the dialog ---------------------------------------------------------------- */

function draw(g) {
  const a = g.campaign.afterBattle;
  const step = stepOf(a);
  const ss = steps();
  const crumbs = `<ol class="cp-steps" aria-label="${esc(t("wzSteps"))}">` + [0, 1, 2, 3, 4, 5].map(n =>
    `<li><button type="button" class="fr${step === n ? " now" : n < step ? " past" : ""}" data-act="wz-goto" data-n="${n}" data-fk="wz-goto:${n}"${step === n ? ' aria-current="step"' : ""}` +
    ` aria-label="${esc(t("wzGoto", { n: n + 1, name: stepName(n, ss) }))}">${n + 1}</button></li>`).join("") + `</ol>`;
  const body = `<p class="cp-stepline" role="status" aria-live="polite">${esc(t("wzStepOf", { n: step + 1, name: stepName(step, ss) }))}</p>` +
    `<p class="muted">${esc(Number(a.obols) ? t("wzTreasuryNow", { n: Number(g.treasury) || 0, add: Number(a.obols) }) : t("wzTreasuryNone", { n: Number(g.treasury) || 0 }))}</p>` + crumbs +
    `<div class="cp-step">${BODIES[step](g, a)}</div>`;
  const ok = applied(g, a, step);
  const last = step === 5;
  const nextName = !last ? stepName(step + 1, ss) : "";
  const foot = btn("wz-discard", t("wzDiscard"), { kind: "quiet" }) +
    btn("wz-back", t("wzBack"), { kind: "line", disabled: step === 0 }) +
    (last ? btn("wz-finish", t("wzFinish"), { kind: "primary" })
      : btn("wz-next", step === 0 ? t("wzBegin") : t("wzNext", { name: nextName }), { kind: step === 0 || ok ? "primary" : "line" }));
  return { body, foot };
}

export function wizardOpen() { return !!document.getElementById("dlg-wz"); }

export function refreshWizard(c) {
  const dlg = document.getElementById("dlg-wz");
  if (!dlg) return;
  const g = c?.g || working();
  if (!g?.campaign?.afterBattle) { dlg.close("done"); return; }
  if (W.skip) { W.skip = false; return; }   // a typed field already shows what it holds
  const fk = document.activeElement?.dataset?.fk;
  const { body, foot } = draw(g);
  const b = dlg.querySelector(".dlg-body"), f = dlg.querySelector(".dlg-foot");
  if (dlg._body !== body) { b.innerHTML = body; dlg._body = body; }
  if (dlg._foot !== foot) { f.innerHTML = foot; dlg._foot = foot; }
  if (fk) dlg.querySelector(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true });
}

export function openWizard(el) {
  opener = el;
  const start = () => {
    const g = working();
    const { body, foot } = draw(g);
    const dlg = openDialog({ id: "dlg-wz", title: t("wzTitle"), cls: "wide wizard", body, foot, opener: el, label: t("close") });
    dlg._body = body; dlg._foot = foot;
  };
  if (!working().campaign?.afterBattle) { if (!cc((g) => { startAfterBattle(g, {}); })) return; }
  start();
}

/* ---- actions --------------------------------------------------------------------- */

const syncTyped = () => document.querySelectorAll("#dlg-wz [data-need]").forEach(b => { b.disabled = !b.dataset.need.split(" ").every(k => isDie(W.dice[k])); });
const setStep = (g, n) => { g.campaign.afterBattle.step = Math.max(0, Math.min(5, n)); };

function malady(roll) {
  const def = maladyFor(cat(), roll);
  const needs = def?.stat_by || (def?.lose_minor_treasure && (working().models.find(isLeader)?.treasures || []).some(k => treasureKind(cat(), k) === "minor"));
  W.stat = ""; W.tre = "";
  if (needs) cc((g) => { g.campaign.afterBattle.maladyRoll = d10(roll); });
  else cc((g) => { applyMalady(g, cat(), d10(roll), {}); });
}

export const wizardActions = {
  "wz-goto": (d) => cc((g) => { setStep(g, Number(d.n)); }),
  "wz-back": () => cc((g) => { setStep(g, stepOf(g.campaign.afterBattle) - 1); }),
  "wz-next": async () => {
    const g = working();
    const a = g.campaign.afterBattle;
    const step = stepOf(a);
    if (!applied(g, a, step) && !(await confirmBox(t("wzSkipAsk"), { ok: t("wzSkipOk"), title: stepName(step, steps()) }))) return;
    cc((c) => { setStep(c, step + 1); });
  },
  "wz-discard": async () => {
    if (!(await confirmBox(t("wzDiscardAsk"), { ok: t("wzDiscard"), danger: true }))) return;
    cc((g) => { delete g.campaign.afterBattle; });
  },
  "wz-finish": async () => {
    const how = await askDeployment(working());
    if (!how) return;
    const ok = cc((g) => { if (how === "pay") payDeployment(g, cat()); finishAfterBattle(g); return { toast: t("cpLogSave"), undo: true }; });
    if (ok) { try { savePlay(working(), afterBattle()); } catch { /* the tally just isn't reset */ } document.getElementById("dlg-wz")?.close("done"); }
  },
  "wz-pick": (d, el) => {
    const key = { environments: "environment", missions: "mission", "dread-omens": "omen" }[d.part];
    openPicker({
      title: t("wzChooseFor", { what: t(key === "environment" ? "wzEnv" : key === "mission" ? "wzMission" : "wzOmen").toLowerCase() }), rows: scenarioRows(d.part), kinds: [],
      confirmLabel: (r) => t("confirmUse", { name: r.name }),
      onConfirm: (k) => cc((g) => { g.campaign.afterBattle.battle[key] = k; }),
    }, el);
  },
  "wz-result": (d) => cc((g) => { if (setBattleResult(g, cat(), d.value)) return { toast: t("wzRewardsGone") }; }),
  "wz-stat": (d) => { W.stat = d.value; refreshWizard(); },
  "wz-tre": (d) => { W.tre = d.value; refreshWizard(); },
  "wz-mal-roll": () => malady(d(10)),
  "wz-mal-typed": () => malady(W.dice.mal),
  "wz-mal-apply": () => cc((g) => {
    const a = g.campaign.afterBattle;
    applyMalady(g, cat(), a.maladyRoll, { stat: W.stat || null, treasure: W.tre === "" || W.tre == null ? null : Number(W.tre) });
    delete a.maladyRoll;
  }),
  "wz-rew-roll": () => cc((g) => { applyVictoryRewards(g, cat(), [d(10), d(10)]); }),
  "wz-rew-typed": () => cc((g) => { applyVictoryRewards(g, cat(), [W.dice.d1, W.dice.d2]); }),
  "wz-tre-roll": () => cc((g) => { setPendingTreasure(g, { kind: "minor", source: "rewards", choices: rollTreasure(cat(), "minor") }); }),
  "wz-inc-roll": (d_) => cc((g) => { applyLairIncome(g, cat(), d_.key, d(10)); }),
  "wz-inc-typed": (d_) => cc((g) => { applyLairIncome(g, cat(), d_.key, W.dice[`inc-${d_.key}`]); }),
  "wz-purl-roll": (d_) => purl(d_.uid, d(10), d(10)),
  "wz-purl-typed": (d_) => purl(d_.uid, W.dice[`p1-${d_.uid}`], W.dice[`p2-${d_.uid}`]),
};

function purl(uid, r1, r2) {
  const move = evaluate(working(), cat()).models.find(x => x.uid === uid)?.stats.move ?? 0;
  cc((g) => { applyPurloiner(g, uid, move, r1, r2); });
}

export const wizardInputs = {
  "wz-die": (v, d_) => { W.dice[d_.k] = v; syncTyped(); },
  "wz-date": (v) => { W.skip = true; cc((g) => { g.campaign.afterBattle.battle.date = v || g.campaign.afterBattle.battle.date; }); },
  "wz-notes": (v) => { W.skip = true; cc((g) => { g.campaign.afterBattle.battle.notes = v.trim(); }) || (W.skip = false); },
  "wz-shattered": (v) => { W.skip = true; cc((g) => { g.campaign.afterBattle.battle.leaderShattered = !!v; }) || (W.skip = false); },
};
