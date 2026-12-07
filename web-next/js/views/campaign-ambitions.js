/** Campaign: the ambitions block (also shown inside the after-battle wizard). */
import {
  tickAmbition, completeAmbition, undoAmbition, rewardTargets, spellTargets, completedCount,
  setPendingTreasure, MAX_ACTIVE_AMBITIONS,
} from "../../../web/js/builder/campaign.js";
import { fill } from "../../../web/js/builder/messages.js";
import { esc, icon, btn, ib, stepper } from "../ui.js";
import { t } from "../words.js";
import { cat, working } from "../app.js";
import { openPicker } from "./picker.js";
import { iname, rowOf, fieldOf, catRows, modelTitle, cc, undoToast, CP } from "./campaign-common.js";

const doneMark = (g, key) => {
  const n = completedCount(g, key);
  return n ? `<span class="cp-tag">${icon("check")}${esc(t("completedMark"))}${n > 1 ? ` ×${n}` : ""}</span>` : "";
};

function completedList(g) {
  const by = new Map();
  for (const e of g.ambitions.log) { if (!by.has(e.ambition)) by.set(e.ambition, []); by.get(e.ambition).push(e); }
  if (!by.size) return "";
  const blocks = [...by].map(([key, list]) => {
    const lines = [...list].reverse().map(e => {
      const to = e.to ? g.models.find(m => m.uid === e.to) : null;
      const target = to ? modelTitle(to) : e.applied?.models?.length > 1 ? t("allModels") : "";
      const when = [e.date, e.battle ? `${t("battle")} ${e.battle}` : ""].filter(Boolean).join(", ");
      return `<li><span>${esc([target, when].filter(Boolean).join(", "))}</span>` +
        (e.id ? btn("cp-amb-undo", t("undo"), { kind: "quiet", args: { id: e.id, key }, attrs: `aria-label="${esc(t("cpAmbUndo", { name: iname(key) }))}"` }) : "") + `</li>`;
    }).join("");
    return `<div class="cp-amb done"><div class="cp-amb-h"><b>${esc(iname(key))}</b>${doneMark(g, key)}</div>` +
      `<p class="muted">${esc(fieldOf(key, "reward"))}</p><ul class="cp-plain">${lines}</ul></div>`;
  }).join("");
  return `<h3 class="cp-sub">${esc(t("cpAmbDone"))}</h3>${blocks}`;
}

export function ambitionsBody(g) {
  const a = g.ambitions;
  const active = a.active.map(key => {
    const r = rowOf(key);
    const goal = Number(r.goal) || 1;
    const prog = a.progress[key] || 0;
    const done = prog >= goal;
    const eff = r.reward_effect || {};
    const chooses = eff.target === "choose" || eff.target === "spell";
    return `<div class="cp-amb${done ? " ready" : ""}">
      <div class="cp-amb-h"><b>${esc(iname(key))}</b>${doneMark(g, key)}<span class="muted">${esc(fieldOf(key, "restrictions"))}</span></div>
      <p>${esc(fieldOf(key, "condition"))} <span class="muted">${esc(fieldOf(key, "reward"))}</span></p>
      <div class="cp-amb-act">
        ${stepper("cp-amb-tick", prog, { label: t("cpAmbProgress", { name: iname(key) }), max: goal, args: { key }, unit: t("cpAmbGoal", { n: goal }) })}
        <span class="muted">/ ${goal}</span>
        <span class="cp-sp"></span>
        ${done ? btn("cp-amb-complete", t("cpAmbComplete"), { kind: "line", ic: "check", args: { key, chooses: chooses ? 1 : 0 } }) : ""}
        ${ib("cp-amb-drop", "x", t("cpAmbDrop", { name: iname(key) }), { args: { key } })}
      </div></div>`;
  }).join("");
  const full = a.active.length >= MAX_ACTIVE_AMBITIONS;
  return `<p class="muted">${esc(t("cpAmbCount", { a: a.active.length, c: a.completed }))}</p>` +
    (active || `<p class="muted">${esc(t("cpAmbNone"))}</p>`) +
    `<div class="row">${btn("cp-amb-add", t("cpAmbAdd"), { kind: "line", ic: "plus", disabled: full, attrs: 'aria-haspopup="dialog"' })}</div>` +
    (full ? `<p class="muted">${esc(t("cpAmbFull"))}</p>` : "") + completedList(g);
}

function complete(key, pick) {
  cc((g) => {
    const spell = rowOf(key).reward_effect?.target === "spell";
    const r = completeAmbition(g, key, cat(), spell ? { spell: pick } : pick);
    if (r.treasure) setPendingTreasure(g, { kind: r.treasure, ambition: r.ambition });
    return { toast: t("cpAmbComplete") + ": " + iname(key), undo: true };
  });
}

export const ambitionActions = {
  "cp-amb-tick": (d) => cc((g) => { tickAmbition(g, d.key, cat(), Number(d.by)); }),
  "cp-amb-drop": (d) => {
    cc((g) => { g.ambitions.active = g.ambitions.active.filter(k => k !== d.key); return { toast: t("cpAmbDropped", { name: iname(d.key) }), undo: true }; });
  },
  "cp-amb-undo": (d) => { cc((g) => { undoAmbition(g, d.id, cat()); return { toast: t("cpAmbUndo", { name: iname(d.key) }), undo: true }; }); },
  "cp-amb-add": (d, el) => {
    const g = working();
    const rows = catRows("ambitions").filter(([k]) => !g.ambitions.active.includes(k)).map(([k, r]) => {
      const n = completedCount(g, k);
      return { value: k, name: iname(k), costText: t("cpAmbGoal", { n: r.goal }), group: fieldOf(k, "restrictions"), kind: fieldOf(k, "restrictions"),
        meta: n ? `${t("completedMark")}${n > 1 ? ` ×${n}` : ""}` : "", rules: `${fieldOf(k, "condition")} ${fieldOf(k, "reward")}` };
    });
    openPicker({
      title: t("cpAmbAdd"), rows, kinds: [],
      confirmLabel: (r) => t("confirmAdd", { name: r.name }),
      onConfirm: (k) => cc((c) => { if (!c.ambitions.active.includes(k)) c.ambitions.active.push(k); }),
    }, el);
  },
  "cp-amb-complete": (d, el) => {
    const g = working();
    const key = d.key;
    const eff = rowOf(key).reward_effect || {};
    if (eff.target !== "choose" && eff.target !== "spell") { complete(key, null); return; }
    const rows = (eff.target === "choose"
      ? rewardTargets(g, cat(), key).map(m => ({ value: m.uid, name: modelTitle(m), costText: "", meta: iname(m.profile) }))
      : spellTargets(g, cat(), key).map(s => ({ value: s, name: iname(s), costText: "", rules: fieldOf(s, "effect") })));
    openPicker({
      title: t("cpAmbRewardTo", { name: iname(key) }), rows,
      confirmLabel: (r) => t("cpAmbGiveTo", { name: r.name }),
      onConfirm: (v) => complete(key, v),
    }, el);
  },
  "cp-amb-activate": (d) => cc((g) => { if (!g.ambitions.active.includes(d.key)) g.ambitions.active.push(d.key); }),
};
