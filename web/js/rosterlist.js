/**
 * Roster view, List part: the whole gathering as one table, a row per
 * model (name, type, cost, stats, gear), small enough to sit under the dice
 * tray. Pure: it takes the roster buildRoster() returns plus a label lookup,
 * so the node tests run it without a DOM. Text always wraps, never cuts.
 */

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const target = (n) => (n == null ? "—" : n === 0 ? "—" : `${n}+`);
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
    const names = (list) => (list || []).map(it => it.name).filter(Boolean);
    const gear = [
      [tr("weapons"), names(m.weapons)], [tr("armour"), names(m.armour)],
      [tr("equipment"), names(m.equipment)], [tr("spells"), names(m.spells)],
      [tr("traits"), names(m.traits)],
      [tr("specialRules"), (m.special || []).map(x => x.name).filter(Boolean)],
    ].filter(([, l]) => l.length).map(([label, list]) => ({ label, text: list.join(", ") }));
    return {
      name: m.header || m.typeName || "",
      type: m.typeName && m.typeName !== m.header ? m.typeName : "",
      keywords: (m.keywords || []).join(" · "),
      cost: m.total,
      stats, gear,
    };
  });
}

/** Largest type size (pt, 0.2 steps down from `max`) whose estimated height
 *  fits `pageMm`; `min` when nothing does, and the table then runs on to a
 *  second page rather than cutting anything. Wrap estimate: gear column
 *  holds `gearChars` characters per line at 7 pt and scales with the size. */
export function fitFontPt(rows, { pageMm = 250, max = 9, min = 6, gearChars = 78, headMm = 22 } = {}) {
  const ptMm = 0.3528;
  for (let pt = max; pt >= min - 1e-9; pt = Math.round((pt - 0.2) * 10) / 10) {
    const cpl = Math.max(10, Math.floor(gearChars * 7 / pt));
    let h = headMm;
    for (const r of rows) {
      const lines = Math.max(2, 1 + r.gear.reduce((n, g) => n + Math.ceil((g.label.length + 2 + g.text.length) / cpl), 0) - (r.gear.length ? 0 : 1));
      h += lines * pt * 1.25 * ptMm + 2.2;
    }
    if (h <= pageMm) return pt;
  }
  return min;
}

/** The page's HTML. `head` is the gathering line above the table. */
export function compactHtml(roster, tr, { pt, pageMm } = {}) {
  const rows = compactRows(roster, tr);
  const size = pt ?? fitFontPt(rows, pageMm ? { pageMm } : {});
  const total = roster.total;
  const left = roster.budget != null ? roster.budget - (roster.counted ?? total) : null;
  const meta = [
    `${rows.length} ${tr("models").toLowerCase()}`,
    `${total} ${tr("obols")}`,
    roster.budget != null ? `${tr("budget").toLowerCase()} ${roster.budget}` : "",
    left != null ? `${(left < 0 ? tr("over") : tr("remaining")).toLowerCase()} ${Math.abs(left)}` : "",
  ].filter(Boolean).join(" · ");
  const body = rows.map(r => `
      <tr>
        <th scope="row"><span class="cl-name">${esc(r.name)}</span>${r.type ? `<span class="cl-type">${esc(r.type)}</span>` : ""}</th>
        <td class="cl-cost">${esc(r.cost)}</td>
        <td class="cl-stats">${r.stats.map(([k, v]) => `<span><i>${esc(k)}</i> <b>${esc(v)}</b></span>`).join(" ")}</td>
        <td class="cl-gear">${r.gear.map(g => `<p><i>${esc(g.label)}</i> ${esc(g.text)}</p>`).join("")}</td>
      </tr>`).join("");
  return `<div class="cl-page" style="font-size:${size}pt">
    <h2 class="cl-title">${esc(roster.covenant?.name || roster.covenant?.raw || "")}</h2>
    <p class="cl-meta">${esc(meta)}</p>
    <table class="cl-table">
      <thead><tr><th scope="col">${esc(tr("model"))}</th><th scope="col">${esc(tr("cost"))}</th><th scope="col">${esc(tr("stats"))}</th><th scope="col">${esc(tr("gear"))}</th></tr></thead>
      <tbody>${body}</tbody>
    </table>
  </div>`;
}
