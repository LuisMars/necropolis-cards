/**
 * Picker compare, with no DOM: which rows are pinned (at most three) and the
 * table that sets them side by side.
 */

import { pickField } from "../i18n.js";
import { label, fill } from "./messages.js";

export const MAX_PINS = 3;

/** Pin or unpin a value. `full` is true when a fourth pin was refused. */
export function togglePin(pins, value) {
  if (pins.includes(value)) return { pins: pins.filter(p => p !== value), full: false };
  if (pins.length >= MAX_PINS) return { pins, full: true };
  return { pins: [...pins, value], full: false };
}

/** Which card fields tell the rows of this list apart, in reading order. */
export function compareFields(key) {
  const cat = key.split("/")[0];
  if (cat.endsWith("-weapons") || cat === "throwing-pots") return ["category", "hands", "attacks", "damage", "range", "special"];
  if (cat === "armours") return ["armour", "effect"];
  if (cat === "spells") return ["school", "ap", "channel", "effect"];
  return ["restrictions", "effect"];
}

const FIELD_LABEL = {
  category: "cmpCategory", hands: "cmpHands", attacks: "cmpAttacks", damage: "cmpDamage", range: "cmpRange",
  special: "cmpSpecial", armour: "cmpArmour", effect: "cmpEffect", school: "cmpSchool", ap: "cmpAp",
  channel: "cmpChannel", restrictions: "cmpRestrictions",
};

/**
 * The table: { cols: [{value, name}], rows: [{label, cells: [text]}] }.
 * `entries`: [{ value, key, row, price, fx }] in pin order; `fx` is the trial
 * result { delta, total, reason } the effect line also uses.
 * A field no pinned row has is left out.
 */
export function compareTable(entries, lang = "en") {
  const L = (k) => label(k, lang);
  const text = (r, k) => {
    const v = String(pickField(r, k, lang) ?? "").trim();
    return v === "—" || v === "-" ? "" : v;
  };
  const rows = [{ label: L("cmpCost"), cells: entries.map(e => e.price) }];
  const seen = new Set();
  for (const e of entries) for (const f of compareFields(e.key)) {
    if (seen.has(f)) continue;
    seen.add(f);
    const cells = entries.map(x => text(x.row, f));
    if (cells.some(Boolean)) rows.push({ label: L(FIELD_LABEL[f]), cells: cells.map(c => c || "—") });
  }
  rows.push({
    label: L("cmpChange"),
    cells: entries.map(e => {
      if (!e.fx) return "—";
      const d = Number(e.fx.delta) || 0;
      return d === 0 ? L("effectNoCost") : fill(L(d > 0 ? "effectPlus" : "effectMinus"), { n: Math.abs(d) });
    }),
  });
  rows.push({
    label: L("cmpStatus"),
    cells: entries.map(e => (e.fx?.reason ? fill(L("effectBreaks"), { why: e.fx.reason }) : L("effectLegal"))),
    breaks: entries.map(e => !!e.fx?.reason),
  });
  return {
    cols: entries.map(e => ({ value: e.value, name: pickField(e.row, "name", lang) || e.key })),
    rows,
  };
}
