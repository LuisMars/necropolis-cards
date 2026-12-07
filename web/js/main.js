/**
 * Boot, the header and the router.
 *
 * Keeps wiring small: every page's logic lives in its own module and
 * exposes an `init*` + `render*` function.
 *
 * Two destinations, each with a local switch, addressed by the hash:
 *   #gatherings            Builder, Gathering view
 *   #gatherings/campaign   Builder, Campaign view
 *   #gatherings/roster     Builder, Roster view: the warband roster sheet
 *   #gatherings/roster/cards  Roster view, Cards: the gathering's card sheets
 *   #cards                 Library
 *   #cards/queue           Print queue
 * The Builder's view state is the Builder's own (`setView`); the address
 * only drives it. The last place is remembered under its own UI key.
 *
 * The <section class="tab"> blocks stay as they were, because the print CSS
 * keys off them: a route just decides which of them are `.active`.
 */

import { state, loadQueue, loadPrinted, loadLang, saveLang, loadWarband, saveWarband } from "./state.js";
import { loadBundle }         from "./data.js";
import { initSync }           from "./sync/ui.js";
import { initPwa }            from "./pwa.js";
import { localChanged }       from "./sync/bus.js";
import { LS }                 from "./sync/keys.js";
import { loadFonts }          from "./fonts.js";
import { initImport, importSharedHash } from "./import.js";
import { initLibrary, renderLibrary } from "./library.js";
import { initWarband, renderWarband, renderCompact, boxesOn, setBoxesOn } from "./warband.js";
import { initBuilder, renderBuilder, setView, rosterPayload, hasDraft } from "./builder-tab.js";
import { keepAwake } from "./builder-play.js";
import { applyPageSize, paper, initPrint, renderPrint, printList, renderSheetsInto, sheetCount, stillNeeded } from "./print.js";
import { payloadCards }       from "./import.js";
import { store }              from "./gatherings.js";
import { label, fill, plural }        from "./builder/messages.js";
import { $, escapeHtml }      from "./util.js";
import { observeSelects }     from "./select.js";
import { icon }               from "./lucide.js";
import { initSwipe }          from "./swipe.js";

// Cut-corner frames draw their lines as background bars. A bar that is not a
// whole number of device pixels renders thinner on one side (fractional widths,
// 125% zoom), so the line weights are snapped to whole device pixels here.
function snapFrameLines() {
  const dpr = window.devicePixelRatio || 1;
  const px = (css) => `${Math.max(1, Math.round(css * dpr)) / dpr}px`;
  const st = document.documentElement.style;
  st.setProperty("--ep-w", px(1.5));
  st.setProperty("--ep-w1", px(1));
  st.setProperty("--ep-b-strong", px(2.5));
}
snapFrameLines();
window.addEventListener("resize", snapFrameLines);


const L = (k) => label(k, state.lang || "en");

/* ---- routes ------------------------------------------------------------------ */

const ROUTES = {
  "gatherings":          { dest: "gatherings", tabs: ["builder"], view: "gathering" },
  "gatherings/campaign": { dest: "gatherings", tabs: ["builder"], view: "campaign" },
  "gatherings/play":     { dest: "gatherings", tabs: ["builder"], view: "play" },
  "gatherings/roster":   { dest: "gatherings", tabs: ["builder", "warband"], view: "roster", part: "sheet" },
  "gatherings/roster/list": { dest: "gatherings", tabs: ["builder", "warband"], view: "roster", part: "list" },
  "gatherings/roster/cards": { dest: "gatherings", tabs: ["builder", "warband"], view: "roster", part: "cards" },
  "cards":               { dest: "cards", tabs: ["library"] },
  "cards/queue":         { dest: "cards", tabs: ["print"] },
};
const LS_ROUTE = "necropolis-ui-route-v1";

let current = null;   // the route name on screen

/** First visit: the last place, else Gatherings if one is saved, else Cards. */
function startRoute() {
  const hash = location.hash.slice(1);
  if (ROUTES[hash]) return hash;
  try { const v = localStorage.getItem(LS_ROUTE); if (ROUTES[v]) return v; } catch {}
  return store.list().length ? "gatherings" : "cards";
}

/** Go somewhere: a new history entry, so Back returns. Applied at once, so
 *  a caller can rely on the new view being drawn when this returns. */
function navigate(name) {
  if (!ROUTES[name]) return;
  if (location.hash.slice(1) !== name) location.hash = name;
  applyRoute(name);
}

function applyRoute(name) {
  if (!ROUTES[name]) {
    name = current || startRoute();
    history.replaceState(null, "", `#${name}`);
  }
  current = name;
  try { localStorage.setItem(LS_ROUTE, name); } catch {}
  const r = ROUTES[name];
  if (r.view) setView(r.view);
  showSections();
  if (r.dest !== "gatherings") keepAwake(false);   // the screen may sleep outside Play
  if (r.dest === "gatherings") renderBuilder();   // its onRender refreshes the header
  if (name === "cards") renderLibrary();
  refreshHeader();
}

/** The sections this route shows. The roster sheet only with a gathering open. */
function showSections() {
  const r = ROUTES[current];
  const tabs = r.tabs.filter(t => t !== "warband" || !!state.warband);
  document.querySelectorAll("section.tab").forEach(s => s.classList.toggle("active", tabs.includes(s.dataset.tab)));
}

// Back, forward, or an edited address.
window.addEventListener("hashchange", () => {
  const name = location.hash.slice(1);
  if (name !== current) applyRoute(name);
});

/* ---- the header -------------------------------------------------------------- */

const $nav        = $("main-nav");
const $queueCount = $("queue-count");
const $queueLink  = $("nav-queue-link");
const $printBtn   = $("global-print-btn");
const $printReason = $("print-reason");
const $settingsBtn = $("nav-settings");
const $settings   = $("settings-sheet");

/** Static markup names its strings in data-i18n (the text after any icon
 *  or checkbox), data-i18n-html (trusted markup from messages.js) and
 *  data-i18n-{placeholder,title,aria-label}. */
function translateStatic() {
  document.title = L("appTitle");
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const text = L(el.dataset.i18n);
    if (!el.children.length) { el.textContent = text; return; }
    const node = [...el.childNodes].reverse().find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
    if (node) node.textContent = ` ${text}`; else el.append(` ${text}`);
  });
  document.querySelectorAll("[data-i18n-html]").forEach(el => { el.innerHTML = L(el.dataset.i18nHtml); });
  for (const a of ["placeholder", "title", "aria-label"]) {
    document.querySelectorAll(`[data-i18n-${a}]`).forEach(el => el.setAttribute(a, L(el.getAttribute(`data-i18n-${a}`))));
  }
}

/** Every label follows the Language setting. */
function refreshLabels() {
  document.documentElement.lang = state.lang || "en";
  translateStatic();
  $nav.setAttribute("aria-label", L("mainNav"));
  $nav.querySelector('a[data-dest="gatherings"]').textContent = L("navGatherings");
  $nav.querySelector('a[data-dest="cards"]').textContent = L("navCards");
  $("nav-settings-label").textContent = L("settings");
  $settingsBtn.setAttribute("aria-label", L("settings"));
  $("settings-title").textContent = L("settings");
  $("settings-close").setAttribute("aria-label", L("close"));
  $("lang-label").textContent = L("language");
  $("lang-select").closest("label").title = L("languageHint");
  $("bd-import-close").textContent = L("close");
}

function refreshHeader() {
  const n = state.queue.length;
  $queueCount.textContent = n;
  $queueLink.setAttribute("aria-label", plural("queueCount", n, state.lang || "en"));
  const r = ROUTES[current] || ROUTES.cards;

  $nav.querySelectorAll(".nav-item").forEach(item => {
    const on = item.dataset.dest === r.dest;
    item.classList.toggle("active", on);
    const a = item.querySelector("a.nav-dest");
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });

  // Phone: the tab strip scrolls sideways; keep the open tab in view (own scroll only).
  const showTab = () => {
    const item = $nav.querySelector(".nav-item.active");
    if (!item || $nav.scrollWidth <= $nav.clientWidth) return;
    const left = item.offsetLeft - $nav.offsetLeft, right = left + item.offsetWidth;
    if (left < $nav.scrollLeft) $nav.scrollLeft = left;
    else if (right > $nav.scrollLeft + $nav.clientWidth) $nav.scrollLeft = right - $nav.clientWidth;
  };
  showTab();
  requestAnimationFrame(showTab);
  if (!$nav._ro && window.ResizeObserver) { $nav._ro = new ResizeObserver(showTab); $nav._ro.observe($nav); }

  // A dot on Gatherings while its gathering has an unsaved draft, on every route.
  const gl = $nav.querySelector('a.nav-dest[data-dest="gatherings"]');
  gl.querySelector(".nav-dot")?.remove();
  if (hasDraft()) {
    const d = document.createElement("span");
    d.className = "nav-dot"; d.setAttribute("role", "img"); d.setAttribute("aria-label", L("unsaved")); d.title = L("unsaved");
    gl.append(d);
  }

  // The Cards switch (Library / Print queue), one copy above each part.
  document.querySelectorAll('[data-local="cards"]').forEach(g => {
    g.setAttribute("aria-label", L("cardsView"));
    g.innerHTML = [["cards", "library"], ["cards/queue", "printQueue"]].map(([to, k]) =>
      `<button type="button" class="secondary" data-route="${to}" aria-pressed="${current === to}">${escapeHtml(L(k))}</button>`).join("");
  });

  // The one primary action names what it prints, or says why it can't.
  let rest, reason = "";
  if (r.part === "cards") {
    const k = rosterCards().length;
    rest = plural("printCardsN", k, state.lang || "en");
    if (!state.warband) reason = L("noGatheringToPrint");
    else if (!k) reason = L("allOwned");
  } else if (r.dest === "gatherings") {
    rest = L("printRoster");
    if (!state.warband) reason = L("noGatheringToPrint");
    else if (!(state.warband.gathering || []).length) reason = L("noModelsToPrint");
  } else {
    const k = printList().length;
    rest = plural("printCardsN", k, state.lang || "en");
    if (!n) reason = L("queueEmpty");
    else if (!k) reason = L("allPrinted");
  }
  const verb = L("printVerb");
  $printBtn.querySelector(".pb-verb").textContent = verb;
  $printBtn.querySelector(".pb-rest").textContent = ` ${rest}`;
  // Phones show only the verb; the name still says what it prints.
  $printBtn.setAttribute("aria-label", `${verb} ${rest}`);

  // Nothing to print: the button and its reason line are not shown at all.
  $printBtn.hidden = !!reason;
  // While the gathering has unsaved changes, Save changes is the one primary.
  $printBtn.classList.toggle("quiet", current !== "cards/queue");
  $printBtn.removeAttribute("aria-disabled");
  $printBtn.title = "";
  $printReason.textContent = "";
  $printReason.hidden = true;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-route]");
  if (b) navigate(b.dataset.route);
});

// Settings: a modal <dialog> sheet (Esc, focus trap and focus return are
// native). A tap on the backdrop closes it; the themed dropdown lists are
// portalled into the dialog, so they count as inside.
function openSettings() { if (!$settings.open) $settings.showModal(); }
$settingsBtn.addEventListener("click", openSettings);
$("settings-close").addEventListener("click", () => $settings.close());
$settings.addEventListener("click", (e) => { if (e.target === $settings) $settings.close(); });

// Print. Show what will print first so it's laid out (some browsers freeze
// a snapshot of hidden tabs and print them as blank), then open the dialog
// on the next frame: the roster on Gatherings, the card sheets on Cards.
$printBtn.addEventListener("click", () => {
  if ($printBtn.hidden) return;
  const roster = ROUTES[current]?.dest === "gatherings";
  navigate(roster ? ({ cards: "gatherings/roster/cards", list: "gatherings/roster/list" }[ROUTES[current].part] || "gatherings/roster") : "cards/queue");
  if (roster) document.body.classList.add("printing-warband");
  requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
});

/* ---- the roster follows the Builder ---------------------------------------------- */

let rosterKey = "";

/* The Roster view's Cards part: every card the gathering uses, matched as
 * "Add cards to queue" matches them, minus the ones already printed when
 * "Skip cards I already have" is on. The shared queue is never touched. */
const LS_SKIP = "necropolis-ui-roster-skip-v1";
let rosterSkip = false;
try { rosterSkip = localStorage.getItem(LS_SKIP) === "1"; } catch {}
function rosterCards() {
  const all = payloadCards(state.warband);
  return rosterSkip ? stillNeeded(all) : all;
}
/** For the Builder's roster bar: which part, the skip choice and the counts. */
function rosterInfo() {
  const cards = state.catalog ? payloadCards(rosterPayload()) : [];
  const shown = rosterSkip ? stillNeeded(cards) : cards;
  return { part: ROUTES[current]?.part || "sheet", skip: rosterSkip, boxes: boxesOn(), cards: shown.length, sheets: sheetCount(shown.length) };
}
function setRosterBoxes(on) {
  setBoxesOn(on);
  renderWarband();
  renderBuilder();
}
function setRosterSkip(on) {
  rosterSkip = !!on;
  try { localStorage.setItem(LS_SKIP, rosterSkip ? "1" : "0"); } catch {}
  localChanged("prefs");
  renderBuilder();
}
/* K7: Paper, Save ink, Print and the "Before you print" box sit in the
 * Builder's roster strip. The Builder redraws its body on every edit, so these
 * static nodes (listeners bound once in print.js) are re-seated after each
 * draw; with no strip on screen they go back to their own tab. */
const $rosterTools = document.querySelector(".wb-toolbar");
const $rosterCheck = $("wb-check");
$("roster-print").addEventListener("click", () => $printBtn.click());
function placeRosterStrip() {
  const slot = document.getElementById("roster-slot");
  if (slot) slot.append($rosterTools, $rosterCheck);
  else if ($rosterTools.parentElement !== $("wb-pages").parentElement) $("wb-pages").before($rosterTools, $rosterCheck);
}
let rosterSheetsKey = "";
/** Show the part the route asks for; lay the card sheets out when shown. */
function renderRosterParts() {
  const cards = ROUTES[current]?.part === "cards";
  const list = ROUTES[current]?.part === "list";
  $("wb-pages").hidden = cards || list;
  $("wb-compact").hidden = !list;
  if (list) renderCompact();
  placeRosterStrip();
  $rosterTools.hidden = cards;
  const $sheets = $("roster-sheets");
  $sheets.hidden = !cards;
  if (!cards) return;
  const cardList = rosterCards();
  const key = JSON.stringify([rosterKey, rosterSkip, $("bleed-toggle").checked, $("backs-toggle").checked, state.printed]);
  if (key === rosterSheetsKey) return;
  rosterSheetsKey = key;
  $sheets.innerHTML = "";
  if (cardList.length) renderSheetsInto($sheets, cardList);
  else $sheets.innerHTML = `<div class="empty-msg">${escapeHtml(L(state.warband ? "allOwned" : "noGatheringToPrint"))}</div>`;
}
/** After every Builder redraw: the roster sheet shows the gathering on
 *  screen, unsaved draft included, through the same Companion App JSON the
 *  Builder exports. Re-laid out only when that JSON or the language changed. */
function syncRoster() {
  const data = rosterPayload();
  const key = JSON.stringify([data, state.lang]);
  if (key !== rosterKey) {
    rosterKey = key;
    state.warband = data;
    saveWarband();
    renderWarband();
  }
  if (current) showSections();
  renderRosterParts();
  refreshHeader();
}

// Always keep the print-tab DOM populated. Some browsers freeze a layout
// snapshot when @media print fires, so just-in-time rendering on
// `beforeprint` isn't reliable — better to keep the sheets ready and pay
// a tiny re-render cost on every queue change.
const onChange = () => { renderPrint(); refreshHeader(); };
window.addEventListener("beforeprint", () => {
  // Printing from Gatherings yields roster sheets; from Cards, the card
  // sheets. `printing-warband` is what the print CSS keys off.
  const roster = ROUTES[current]?.dest === "gatherings";
  document.body.classList.toggle("printing-warband", roster);
  // Roster sheet, List and card sheets all follow the chosen paper.
  applyPageSize(paper());
  renderPrint();
});

initImport({
  onChange,
  onImported: () => navigate("gatherings"),
  openQueue: () => navigate("cards/queue"),
  onPanel: () => renderBuilder(),
});
initLibrary({ onChange });
initWarband();
initSwipe();
initBuilder({ onChange, navigate, onRender: syncRoster, rosterInfo, setRosterSkip, setRosterBoxes });
initPrint({ onChange, onPaper: () => { renderWarband(); renderRosterParts(); } });
// "Only what I still need" changes how many cards print.
$("need-toggle").addEventListener("change", refreshHeader);

// Language selector (Settings). The printed material (cards, roster) and the
// Builder are localised, so changing it re-renders those views.
loadLang();
const $langSelect = $("lang-select");
$langSelect.value = state.lang;
$langSelect.addEventListener("change", () => {
  state.lang = $langSelect.value === "es" ? "es" : "en";
  saveLang();
  refreshLabels();
  if (current === "cards") renderLibrary();
  renderBuilder();
  renderPrint();
  refreshHeader();
});

// Static markup marks its icons with data-icon (Lucide, web/js/lucide.js).
document.querySelectorAll("[data-icon]").forEach(el => {
  el.innerHTML = icon(el.dataset.icon);
  el.setAttribute("aria-hidden", "true");
});

// Themed dropdowns for every select, now and as views redraw (select.js;
// touch keeps the native picker). Its strings follow the Language setting:
// read each time a list opens, and per select from data-* where set.
observeSelects(document, {
  get filterPlaceholder() { return L("filterOptions"); },
  get noMatches() { return L("pickerNone"); },
});

loadQueue();
loadPrinted();
loadWarband();
refreshLabels();

// Device sync (Settings > Sync). Off until the player signs in. When a sync
// brings in data from another device, read it all again and redraw.
function refreshFromStorage() {
  loadLang();
  $langSelect.value = state.lang;
  loadQueue(); loadPrinted(); loadWarband();
  try { rosterSkip = localStorage.getItem(LS_SKIP) === "1"; } catch {}
  refreshLabels();
  if (current === "cards") renderLibrary();
  renderBuilder();
  renderPrint();
  refreshHeader();
}
const pwa = initPwa({ lang: () => state.lang || "en" });
document.getElementById("lang-select")?.addEventListener("change", () => pwa.render());
initSync({
  lang: () => state.lang || "en",
  onPulled: refreshFromStorage,
  onConflicts: openSettings,
});
// A full share link arrives as "#import=...": keep it, then offer it once the data is loaded.
const sharedHash = location.hash.slice(1).startsWith("import=") ? location.hash.slice(1) : null;
current = startRoute();
history.replaceState(null, "", `#${current}`);
showSections();
refreshHeader();

// Fonts load in parallel with the data bundle; whichever finishes second
// triggers the first render of the print preview.
Promise.all([loadFonts(), loadBundle()]).then(() => {
  // Always render the print tab so the sheets DOM is ready when the user
  // hits Print from anywhere. Cost is negligible (<10ms for a typical queue).
  renderPrint();
  applyRoute(current);
  if (ROUTES[current].dest !== "gatherings") renderBuilder();   // keeps the roster ready
  if (sharedHash) importSharedHash(sharedHash);
}).catch(e => {
  console.error(e);
  document.querySelector("main").innerHTML =
    `<div class="empty-msg">${escapeHtml(L("loadFailed"))}` +
    (/^(localhost|127\.|\[::1\])/.test(location.hostname) || location.protocol === "file:"
      ? `<br><br><small class="muted">${escapeHtml(fill(L("loadFailedTech"), { error: e.message }))}</small>` : "") + `</div>`;
});
