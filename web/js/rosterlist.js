/**
 * Roster view, List part: the whole gathering as one table, a row per
 * model (name, type, cost, stats, gear), small enough to sit under the dice
 * tray. Pure: it takes the roster buildRoster() returns plus a label lookup,
 * so the node tests run it without a DOM. Text always wraps, never cuts.
 */

import { icon } from "./icons.js";

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const target = (n) => (n == null ? "—" : n === 0 ? "—" : `${n}+`);
const fill = (s, n) => s.replace("{n}", n);
const val = (n) => (n == null || n === "" ? "—" : String(n));

/** One plain-data row per model. `tr(key)` gives a roster label. */
export function compactRows(roster, tr) {
  return roster.members.map(m => {
    const s = m.stats || {};
    const stats = [
      [tr("apAbbr"), val(s.ap)], [tr("moveAbbr"), val(s.m)], [tr("violAbbr"), target(s.viol)],
      [tr("rngdAbbr"), target(s.rngd)], [tr("hpAbbr"), val(s.hp)],
    ];
    if (m.mana != null) stats.push([tr("manaAbbr"), val(m.mana)]);
    // An item is its name plus the numbers a player looks up: attacks, damage
    // and range; a spell's AP and channel; an armour's value.
    const items = (list) => (list || []).filter(it => it.name).map(it => ({
      name: it.name,
      facts: (it.facts || []).map(f => ({ g: f.g || "", k: f.k ? tr(f.k) : "", v: f.v })),
    }));
    const names = (list) => (list || []).filter(it => it.name).map(it => ({ name: it.name, facts: [] }));
    const gear = [
      [tr("weapons"), items(m.weapons)], [tr("armour"), items(m.armour)],
      [tr("equipment"), names(m.equipment)], [tr("spells"), items(m.spells)],
      [tr("traits"), names(m.traits)],
      [tr("specialRules"), names(m.special)],
    ].filter(([, l]) => l.length).map(([label, list]) => ({
      label, items: list,
      // Plain text of the line, for the fit estimate.
      text: list.map(it => it.name + (it.facts.length ? " " + it.facts.map(f => f.k + f.v).join(" · ") : "")).join(", "),
    }));
    return {
      name: m.header || m.typeName || "",
      type: m.typeName && m.typeName !== m.header ? m.typeName : "",
      keywords: (m.keywords || []).join(" · "),
      cost: m.total,
      stats, gear,
    };
  });
}

/** Each special rule and trait once, A to Z, with its text. */
export function rulesSummary(roster) {
  const seen = new Map();
  for (const m of roster.members) {
    for (const r of [...(m.special || []).map(x => ({ name: x.name, text: x.effect })),
                     ...(m.traits || []).map(x => ({ name: x.name, text: x.body }))]) {
      if (!r.name || !r.text) continue;
      const key = r.name.toLowerCase();
      if (!seen.has(key)) seen.set(key, { name: r.name, text: String(r.text).replace(/\s+/g, " ").trim() });
    }
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Largest type size (pt, 0.2 steps down from `max`) whose estimated height
 *  fits `pageMm`; `min` when nothing does, and the table then runs on to a
 *  second page rather than cutting anything. Wrap estimate: gear column
 *  holds `gearChars` characters per line at 7 pt and scales with the size. */
export function fitFontPt(rows, { pageMm = 250, max = 9, min = 6, gearChars = 78, headMm = 22, rules = [] } = {}) {
  const ptMm = 0.3528;
  for (let pt = max; pt >= min - 1e-9; pt = Math.round((pt - 0.2) * 10) / 10) {
    const cpl = Math.max(10, Math.floor(gearChars * 7 / pt));
    let h = headMm;
    for (const r of rows) {
      const lines = Math.max(2, 1 + r.gear.reduce((n, g) => n + Math.ceil((g.label.length + 2 + g.text.length) / cpl), 0) - (r.gear.length ? 0 : 1));
      h += lines * pt * 1.25 * ptMm + 2.2;
    }
    if (rules.length) {
      // Two columns at 0.85 of the size; each rule is a wrapped paragraph.
      const rcpl = Math.floor(gearChars * 1.1 * 7 / (pt * 0.85));
      const lines = rules.reduce((n, r) => n + Math.ceil((r.name.length + 2 + r.text.length) / rcpl), 0);
      h += 9 + (Math.ceil(lines / 2) + rules.length / 2) * pt * 0.85 * 1.25 * ptMm;
    }
    if (h <= pageMm) return pt;
  }
  return min;
}

const itemHtml = (it) => `<span class="cl-it">${esc(it.name)}${it.facts.length
  ? ` <span class="cl-f">${it.facts.map(f => `${f.g ? icon(f.g) : ""}${f.k ? `<em>${esc(f.k)}</em> ` : ""}${esc(f.v)}`).join(" · ")}</span>` : ""}</span>`;

/** The page's HTML. `head` is the gathering line above the table. */
export function compactHtml(roster, tr, { pt, pageMm } = {}) {
  const rows = compactRows(roster, tr);
  const rules = rulesSummary(roster);
  const size = pt ?? fitFontPt(rows, { rules, headMm: 22 + 12, ...(pageMm ? { pageMm } : {}) });
  const total = roster.total;
  const left = roster.budget != null ? roster.budget - (roster.counted ?? total) : null;
  const meta = [
    `${rows.length} ${tr("models").toLowerCase()}`,
    `${total} ${tr("obols")}`,
    roster.budget != null ? `${tr(roster.budgetKey || "budget").toLowerCase()} ${roster.budget}` : "",
    left != null ? `${(left < 0 ? tr("over") : tr("remaining")).toLowerCase()} ${Math.abs(left)}` : "",
  ].filter(Boolean).join(" · ");
  const body = rows.map(r => `
      <tr>
        <th scope="row"><span class="cl-name">${esc(r.name)}</span>${r.type ? `<span class="cl-type">${esc(r.type)}</span>` : ""}</th>
        <td class="cl-cost">${esc(r.cost)}</td>
        <td class="cl-stats">${r.stats.map(([k, v]) => `<span><i>${esc(k)}</i> <b>${esc(v)}</b></span>`).join(" ")}</td>
        <td class="cl-gear">${r.gear.map(g => `<p><i>${esc(g.label)}</i> ${g.items.map(itemHtml).join(", ")}</p>`).join("")}</td>
      </tr>`).join("");
  return `<div class="cl-page" style="font-size:${size}pt">
    <h2 class="cl-title">${esc(roster.covenant?.name || roster.covenant?.raw || "")}</h2>
    <p class="cl-meta">${esc(meta)}</p>
    ${roster.problems ? `<p class="cl-legal">${esc(fill(tr(roster.problems === 1 ? "notLegal1" : "notLegal"), roster.problems))}</p>` : ""}
    <table class="cl-table">
      <thead><tr><th scope="col">${esc(tr("model"))}</th><th scope="col">${esc(tr("cost"))}</th><th scope="col">${esc(tr("stats"))}</th><th scope="col">${esc(tr("gear"))}</th></tr></thead>
      <tbody>${body}</tbody>
    </table>
    ${rules.length ? `<section class="cl-rules"><h3>${esc(tr("rulesInList"))}</h3><dl>${rules.map(r => `<div><dt>${esc(r.name)}</dt> <dd>${esc(r.text)}</dd></div>`).join("")}</dl></section>` : ""}
    <p class="cl-legend">${["bolt:apAbbr", "diamond:attacksAbbr", "shield:armour", "heart:hpAbbr", "drop:manaAbbr"].map(x => { const [g, k] = x.split(":"); return `<span>${icon(g)} ${esc(tr(k))}</span>`; }).join(" ")}</p>
  </div>`;
}
