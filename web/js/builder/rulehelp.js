/**
 * The rule text a chip unfolds on a model card. Pure: a catalog row in, the
 * lines a player reads out. Weapons show their numbers and special rule;
 * traits, spells, armour and equipment show their effect. Nothing here is
 * saved: which chips are open lives in memory in builder-tab.js.
 */
import { pickField } from "../i18n.js";
import { categoryOf } from "./catalog.js";

const blank = (s) => { const t = String(s ?? "").trim(); return t === "—" || t === "-" ? "" : t; };

/**
 * @param {object|null} row  catalog row of the chip's item
 * @param {string} lang  "en" | "es"
 * @param {(k: string) => string} L  interface label lookup
 * @returns {string[]}  paragraphs; empty when the row has nothing to unfold
 */
export function ruleLines(row, lang, L = (k) => k) {
  if (!row) return [];
  const get = (k) => blank(pickField(row, k, lang));
  const out = [];
  if (row.damage != null && (row.range != null || row.attacks != null)) {
    const nums = [["range", row.range], ["attacks", row.attacks], ["damage", row.damage]]
      .filter(([, v]) => blank(v)).map(([k, v]) => `${L(k)} ${blank(v)}`);
    if (nums.length) out.push(nums.join(" · "));
  }
  if (row.armour_tag) out.push(get("armour_tag"));
  for (const k of ["special", "effect"]) {
    const t = get(k);
    if (t) out.push(...t.split(/\n+/).map(s => s.trim()).filter(Boolean));
  }
  return out;
}

/** The key a chip's open state is kept under: stable when chips reorder. */
export const openKey = (uid, list, key) => `${uid}|${list}|${key}`;

/** Every chip a model shows in Play: its rules lists, then the treasures it carries. */
export const playItems = (m) => [...(m.traits || []), ...(m.weapons || []), ...(m.spells || []), ...(m.armour || []), ...(m.equipment || []), ...(m.treasures || [])];

/** Stat labels that open a term box (the label key is also the message key suffix). */
export const STAT_TERMS = ["ap", "move", "violence", "ranged", "hp"];

/**
 * The head line of a chip's box: name, kind, cost ("Blade · Melee Weapons, 10 obols").
 * @param {string} key  catalog key "category/slug"
 */
export function headLine(row, key, lang, L = (k) => k) {
  if (!row) return "";
  const name = pickField(row, "name", lang) || key;
  const kind = L("cat-" + categoryOf(key));
  const n = Number(row.obols) || 0;
  const t = L(n ? "kindCost" : "kindFree");
  return t.replace("{name}", name).replace("{kind}", kind).replace("{n}", n);
}

/** The Damage box: names both numbers of a "G / H" damage. "" when the row has no two-number damage. */
export function damageTerm(row, L = (k) => k) {
  const m = String(row?.damage ?? "").match(/(\d+)\s*\/\s*(\d+)/);
  return m ? L("termDamage").replace(/\{g\}/g, m[1]).replace(/\{h\}/g, m[2]) : "";
}
