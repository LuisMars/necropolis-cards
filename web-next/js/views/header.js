/**
 * The header (the only fixed bar) and the Problems panel under it.
 * Phone: brand mark · totals · Undo · Menu. Wide: wordmark · Gatherings,
 * Cards · totals · Undo · Print · Settings.
 */
import { state } from "../../../web/js/state.js";
import { campaignStarted } from "../../../web/js/builder/rules.js";
import { describe, itemName } from "../../../web/js/builder/messages.js";
import { esc, icon, ib, btn, ctl } from "../ui.js";
import { t, tn, lang } from "../words.js";
import { undoable, screens, cat } from "../app.js";

const queueCount = () => (state.queue || []).length;

/** The totals cluster for a gathering screen. */
export function totals(c) {
  const { g, ev } = c;
  if (!g) return "";
  const camp = campaignStarted(g);
  const limit = camp ? ev.deploymentLimit : ev.budget;
  const over = limit != null && ev.total > limit;
  const left = limit != null ? limit - ev.total : null;
  const sub = left == null ? t("obols") : over ? t("obolsOver", { n: -left }) : camp ? t("deployedOfLimit") : t("obolsLeft", { n: left });
  const n = ev.warnings.length;
  return `<div class="tot${over ? " over" : ""}"><b class="num">${ev.total}${limit != null ? ` <span class="muted">/ ${limit}</span>` : ""}</b><small>${esc(sub)}</small></div>` +
    `${camp
      ? `<div class="tot"><b class="num">${g.treasury ?? 0}<span class="vh"> ${esc(t("obols"))}</span></b><small>${esc(t("treasuryUnit"))}</small></div>`
      : ""}<div class="tot${camp ? " wide-only" : ""}"><b class="num">${g.models.length}</b><small>${esc(tn("modelsN", g.models.length).replace(/^\d+\s*/, ""))}</small></div>` +
    (n
      ? ctl("probs", `${icon("triangle-alert")}<span class="tot"><b class="num">${n}</b><span class="lbl">${esc(tn("problemsN", n).replace(/^\d+\s*/, ""))}</span></span>`, { cls: "probs-btn bad", attrs: `aria-expanded="${c.S.probs}" aria-controls="probs"` })
      : `<span class="probs-btn ok">${icon("circle-check")}<span class="lbl">${esc(t("valid"))}</span></span>`);
}

export function header(c) {
  const r = c.route;
  const sc = screens[r.view];
  const sum = sc?.head ? sc.head(c)
    : r.dest === "gatherings" ? totals(c)
    : `<span class="hdr-title phone-only">${esc(r.view === "queue" ? t("printQueue") : t("cards"))}</span>`;
  const q = queueCount();
  const hasSum = r.dest === "gatherings" && !!c.g && !c.S.newForm && !!String(sum).trim();
  const l1 = [
    ["#gatherings", t("gatherings"), r.dest === "gatherings", ""],
    ["#cards", t("cards"), r.dest === "cards", q ? `<span class="count">(${q})</span>` : ""],
  ];
  return `<div class="hdr-in">
    <a class="brand" href="#gatherings" aria-label="${esc(t("brand"))}"><span class="short" aria-hidden="true">N</span><span class="long">${esc(t("brand"))}</span></a>
    <nav class="l1" aria-label="${esc(t("mainNav"))}">${l1.map(([h, l, cur, x]) =>
      `<a href="${h}"${cur ? ' aria-current="page"' : ""} data-fk="l1:${h}">${esc(l)}${x}</a>`).join("")}</nav>
    <div class="hdr-sum">${sum}</div>
    <div class="hdr-tools${hasSum || sc?.head ? "" : " nosum"}">
      ${r.dest === "gatherings" && c.g ? ib("undo", "undo-2", t("undo"), { disabled: !undoable(), show: matchMedia("(min-width: 861px)").matches }) : ""}
      <span class="wide-only">${btn("print", t("print"), { kind: "quiet", ic: "printer" })}</span>
      <span class="wide-only">${ib("settings", "settings", t("settings"), { show: true })}</span>
      <span class="phone-only">${ib("menu", "menu", t("menu"), { attrs: 'aria-haspopup="dialog"' })}</span>
    </div></div>`;
}

/** Every problem, with the model it is on and a way to get there. */
export function probsPanel(c) {
  const { g, ev } = c;
  const nameOf = (uid) => {
    const m = g.models.find(x => x.uid === uid);
    return m ? (m.name || itemName(cat(), m.profile, lang())) : "";
  };
  return `<h2 tabindex="-1">${esc(tn("problemsN", ev.warnings.length))}${ib("probs-close", "x", t("close"))}</h2><ol>` +
    ev.warnings.map((w, i) => `<li class="prob-row">${icon("triangle-alert")}<span>${w.model ? `<b>${esc(nameOf(w.model))}:</b> ` : ""}${esc(describe(w, cat(), lang()))}</span>` +
      (w.model ? btn("goto", t("goTo"), { kind: "quiet", ic: "chevron-right", args: { uid: w.model, code: w.code, i } }) : "") + `</li>`).join("") + `</ol>`;
}
