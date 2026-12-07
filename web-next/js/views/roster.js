/**
 * Roster: print the gathering. Sheet, List and Cards parts (routes
 * #gatherings/roster, /list, /cards). The controls are drawn here; the pages
 * themselves are the old renderers' (warband.js, rosterlist.js, print.js) into
 * the static #print-host, so printed output is the old app's.
 */
import { esc, btn, seg, check, note } from "../ui.js";
import { t, addWords, lang } from "../words.js";
import { working, cat, go, render as redraw } from "../app.js";
import { gatheringHead } from "./build.js";
import { toAppJson } from "../../../web/js/builder/appjson.js";
import { state, saveWarband } from "../../../web/js/state.js";
import { payloadCards } from "../../../web/js/import.js";
import { stillNeeded } from "../../../web/js/print.js";
import { renderWarband, renderCompact } from "../../../web/js/warband.js";
import { plural } from "../../../web/js/builder/messages.js";
import * as H from "./cards-host.js";

addWords({
  roPartLabel: ["Part of the roster", "Parte de la hoja"],
  roFormat:    ["Format", "Formato"],
  paperLetter: ["Letter", "Carta"],
  paperA4:     ["A4", "A4"],
  roFit:       ["Preview size", "Tamaño de la vista previa"],
  roFitW:      ["Fit width", "Ajustar al ancho"],
  ro100:       ["100%", "100%"],
  roCheck:     ["In the print dialog: paper {paper}, margins None, scale 100%. The preview here is fitted to your screen.", "En el diálogo de impresión: papel {paper}, márgenes Ninguno, escala 100%. La vista previa se ajusta a tu pantalla."],
  roPrintN:    ["Print {what}", "Imprimir {what}"],
});

let FIT = true;   // phone preview: whole page in the width, or 100% scrolling inside its box
const PARTS = [["sheet", "gatherings/roster", "rosterSheet"], ["list", "gatherings/roster/list", "rosterList"], ["cards", "gatherings/roster/cards", "rosterCards"]];

/** The Companion App JSON of the gathering on screen, as the old roster derived it. */
let memo = { key: "", data: null };
function payload(c) {
  if (!c.g || !cat()) return null;
  const key = JSON.stringify([c.g, lang()]);
  if (memo.key !== key) memo = { key, data: toAppJson(c.g, cat()) };
  return memo.data;
}

function cardList(data) {
  const all = data ? payloadCards(data) : [];
  return H.skip() ? stillNeeded(all) : all;
}

export const paperChoices = () => [{ value: "a4", label: t("paperA4") }, { value: "letter", label: t("paperLetter") }];

/** Paper, Save ink and "Before you print": shared with the queue. */
export function printOptions({ extra = "", lead = "", tail = "" } = {}) {
  const p = H.paper();
  return `<div class="ro-opts">${lead}
    <div class="ro-paper"><p class="ro-lbl">${esc(t("paperLabel"))}</p>${seg("ro-paper", paperChoices(), p, { label: t("paperLabel") })}</div>
    <div class="ro-checks">${check("ro-ink", t("inkShort"), H.ink())}${extra}</div>${tail}
  </div>` + note(`<b>${esc(t("checkTitle"))}</b> ${esc(t("roCheck", { paper: p === "letter" ? t("paperLetter") : t("paperA4") }))}`, "info", { html: true, id: "ro-check" });
}

/** Why the roster cannot print now ("" when it can). */
export function blocked(c) {
  const part = c.route.part || "sheet";
  const data = payload(c);
  if (!data?.gathering?.length) return t("noModelsToPrint");
  if (part === "cards" && !cardList(data).length) return t("allOwned");
  return "";
}

export function render(c) {
  const part = c.route.part || "sheet";
  const data = payload(c);
  const models = data?.gathering?.length || 0;
  const cards = part === "cards" ? cardList(data) : [];
  let reason = "";
  if (!models) reason = t("noModelsToPrint");
  else if (part === "cards" && !cards.length) reason = t("allOwned");
  const sheets = Math.ceil(cards.length / 9) * (H.Q.backs ? 2 : 1);
  const label = part === "cards" ? t("roPrintN", { what: plural("printCardsN", cards.length, lang()) }) : t("rosterPrint");
  const extra = part === "sheet" ? check("ro-boxes", t("trackBoxes"), H.boxesOn()) : part === "cards" ? check("ro-skip", t("skipOwned"), H.skip()) : "";
  return gatheringHead(c) + `<div class="ro measure">
    ${printOptions({
      extra,
      lead: `<div class="ro-fmt"><p class="ro-lbl">${esc(t("roFormat"))}</p>` + seg("ro-part", PARTS.map(([k, , l]) => ({ value: k, label: t(l) })), part, { label: t("roPartLabel"), cls: "ro-parts" }) + `</div>`,
    })}
    ${part !== "cards" && models ? `<div class="ro-fit">${seg("ro-fit", [{ value: "fit", label: t("roFitW") }, { value: "100", label: t("ro100") }], FIT ? "fit" : "100", { label: t("roFit") })}</div>` : ""}
    <div class="ro-go">${btn("print", label, { kind: "primary", ic: "printer", disabled: !!reason })}</div>
    ${part === "cards" && cards.length ? `<p class="ro-sum num">${esc(plural("sheetsN", sheets, lang()))} · ${esc(plural("cardsN", cards.length, lang()))}</p>` : ""}
    ${reason ? `<p class="muted ro-why">${esc(reason)}</p>` : ""}
  </div>`;
}

/** After the page is drawn: show the one part, then let the old renderers fill it. */
export function after(c) {
  const part = c.route.part || "sheet";
  const data = payload(c);
  H.syncChrome();
  fitPages();
  const host = (id) => document.getElementById(id);
  if (!data) { H.showPart(""); return; }
  // The roster is a function of this JSON (and the language), kept as the old app kept it.
  if (JSON.stringify(state.warband) !== JSON.stringify(data)) { state.warband = data; saveWarband(); }
  const key = JSON.stringify([data, lang(), H.paper(), H.ink(), H.boxesOn()]);
  if (part === "sheet") {
    H.showPart("wb-pages");
    if (host("wb-pages")._key !== key) { host("wb-pages")._key = key; renderWarband(); }
  } else if (part === "list") {
    H.showPart("wb-compact");
    if (host("wb-compact")._key !== key) { host("wb-compact")._key = key; renderCompact(); }
  } else {
    H.showPart("roster-sheets");
    const list = cardList(data);
    if (list.length) H.fillSheets(host("roster-sheets"), list);
    else { host("roster-sheets").innerHTML = ""; }
  }
}

/** Phone: shrink the page previews (screen only) so a whole page fits the width. */
function fitPages() {
  const h = document.getElementById("print-host");
  if (!h) return;
  const cs = getComputedStyle(h);
  const avail = h.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const page = (H.paper() === "letter" ? 215.9 : 210) * 96 / 25.4;
  h.style.setProperty("--ro-zoom", FIT ? String(Math.min(1, Math.max(0.2, avail / page)).toFixed(4)) : "1");
  h.dataset.roFit = FIT ? "fit" : "100";
}
let fitBound = false;
if (typeof window !== "undefined" && !fitBound) { fitBound = true; window.addEventListener("resize", () => fitPages()); }

export const actions = {
  "ro-part": (d) => go(PARTS.find(p => p[0] === d.value)?.[1] || "gatherings/roster"),
  "ro-fit": (d) => { FIT = d.value === "fit"; redraw(); },
  "ro-paper": (d) => { H.setPaper(d.value); redraw(); },
};
export const inputs = {
  "ro-ink": (v) => { H.setInk(v); redraw(); },
  "ro-boxes": (v) => { H.setBoxes(v); redraw(); },
  "ro-skip": (v) => { H.setSkip(v); redraw(); },
};
